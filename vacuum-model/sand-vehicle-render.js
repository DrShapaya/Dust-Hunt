function createSandVehicleRenderer(gl, program, lighting, lightProjection, sunDirection, depthSize, eyeDirection, colors) {
  const rig = sandVacuumRig;
  const vertex = `
    layout(location=0) in vec3 position;
    layout(location=1) in vec3 surfaceNormal;
    uniform mat4 objectProjection;
    uniform mat4 viewProjection;
    uniform mat4 lightProjection;
    uniform vec4 actor;
    out vec4 shadow;
    out vec3 normal;
    void main() {
      vec4 world = objectProjection * vec4(position, 1.0);
      world.xyz=world.xyz*actor.w+actor.xyz;
      normal = mat3(objectProjection) * surfaceNormal;
      shadow = lightProjection * world;
      gl_Position = viewProjection * world;
    }
  `;
  const shadowPass = program(vertex, 'precision highp float; void main() {}');
  const colorPass = program(vertex, lighting + `
    uniform vec3 base;
    uniform float roughness;
    uniform float metalness;
    uniform vec3 eyeDirection;
    in vec4 shadow;
    in vec3 normal;
    out vec4 color;
    void main() {
      vec3 n = normalize(normal);
      float light = sunlight(shadow, 0.00055);
      float direct = max(0.0, dot(n, sunDirection));
      float sky = 0.30 + 0.26 * clamp(0.5 + n.y * 0.5, 0.0, 1.0);
      vec3 halfVector = normalize(sunDirection + eyeDirection);
      float shine = pow(max(0.0, dot(n, halfVector)), mix(92.0, 6.0, roughness));
      float rim = pow(1.0 - max(0.0, dot(n, eyeDirection)), 3.0);
      vec3 reflected = mix(vec3(0.24), base + vec3(0.12), metalness);
      vec3 rgb = base * (sky + direct * light * 0.70)
        + reflected * (shine * light * 0.61 + rim * 0.075);
      color = vec4(pow(clamp(rgb, 0.0, 1.0), vec3(1.0 / 2.2)), 1.0);
    }
  `);

  const uniform = (pass, name) => gl.getUniformLocation(pass, name);
  const modelColor = uniform(colorPass, 'base');
  const modelRoughness = uniform(colorPass, 'roughness');
  const modelMetalness = uniform(colorPass, 'metalness');
  const matrices = new Map([colorPass, shadowPass].map(pass => [pass, {
    view: uniform(pass, 'viewProjection'), actor:uniform(pass,'actor'),
    object: uniform(pass, 'objectProjection'),
  }]));
  gl.useProgram(colorPass);
  gl.uniformMatrix4fv(uniform(colorPass, 'lightProjection'), false, lightProjection);
  gl.uniform3fv(uniform(colorPass, 'sunDirection'), sunDirection);
  gl.uniform3fv(uniform(colorPass, 'eyeDirection'), eyeDirection);
  gl.uniform1i(uniform(colorPass, 'shadowMap'), 0);
  gl.uniform1f(uniform(colorPass, 'shadowTexel'), 1 / depthSize);

  const identity = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
  function multiply(a, b) {
    const result = new Float32Array(16);
    for (let col = 0; col < 16; col += 4) {
      for (let row = 0; row < 4; row++) {
        result[col + row] = a[row] * b[col] + a[4 + row] * b[col + 1]
          + a[8 + row] * b[col + 2] + a[12 + row] * b[col + 3];
      }
    }
    return result;
  }
  function nodeMatrix(node) {
    if (node.matrix) return node.matrix;
    const [x, y, z, w] = node.rotation ?? [0, 0, 0, 1];
    const [sx, sy, sz] = node.scale ?? [1, 1, 1];
    const [tx, ty, tz] = node.translation ?? [0, 0, 0];
    return new Float32Array([
      (1 - 2 * (y * y + z * z)) * sx, 2 * (x * y + z * w) * sx, 2 * (x * z - y * w) * sx, 0,
      2 * (x * y - z * w) * sy, (1 - 2 * (x * x + z * z)) * sy, 2 * (y * z + x * w) * sy, 0,
      2 * (x * z + y * w) * sz, 2 * (y * z - x * w) * sz, (1 - 2 * (x * x + y * y)) * sz, 0,
      tx, ty, tz, 1,
    ]);
  }
  function turn(angle, x = 0, y = 0, z = 0, scale = 1) {
    const s = Math.sin(angle) * scale;
    const c = Math.cos(angle) * scale;
    return new Float32Array([c, 0, -s, 0, 0, scale, 0, 0, s, 0, c, 0, x, y, z, 1]);
  }
  function nozzlePose(pose) {
    const pitch = pose.pitch;
    const offset = rig.mouthOffset;
    const s = Math.sin(pitch);
    const c = Math.cos(pitch);
    return multiply(turn(pose.mouthYaw, pose.mouthX, pose.mouthY, pose.mouthZ, rig.scale),
      new Float32Array([1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, s * offset, -c * offset, 1]));
  }

  const bytes = Uint8Array.from(atob(sandVacuumGLB), char => char.charCodeAt(0));
  const jsonEnd = new DataView(bytes.buffer).getUint32(12, true) + 20;
  const asset = JSON.parse(new TextDecoder().decode(bytes.subarray(20, jsonEnd)));
  const binary = bytes.subarray(jsonEnd + 8);
  const bindings = new Map();
  function bind(accessor, target) {
    const view = asset.bufferViews[accessor.bufferView];
    const key = target + ':' + accessor.bufferView;
    if (!bindings.has(key)) {
      const buffer = gl.createBuffer();
      gl.bindBuffer(target, buffer);
      const offset = view.byteOffset ?? 0;
      gl.bufferData(target, binary.subarray(offset, offset + view.byteLength), gl.STATIC_DRAW);
      bindings.set(key, buffer);
    } else {
      gl.bindBuffer(target, bindings.get(key));
    }
    return view;
  }
  function geometry(primitive) {
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    for (const [location, semantic] of [[0, 'POSITION'], [1, 'NORMAL']]) {
      const accessor = asset.accessors[primitive.attributes[semantic]];
      const view = bind(accessor, gl.ARRAY_BUFFER);
      gl.enableVertexAttribArray(location);
      gl.vertexAttribPointer(location, 3, gl.FLOAT, false, view.byteStride ?? 0, accessor.byteOffset ?? 0);
    }
    const indices = asset.accessors[primitive.indices];
    if (indices) bind(indices, gl.ELEMENT_ARRAY_BUFFER);
    return {
      vao, indices, count: indices?.count ?? asset.accessors[primitive.attributes.POSITION].count,
      material: asset.materials[primitive.material].pbrMetallicRoughness,
      finish: asset.materials[primitive.material].name,
    };
  }
  const parts = [];
  let hoseMaterial;
  function walk(id, parent, pivot = null) {
    const node = asset.nodes[id];
    const local = nodeMatrix(node);
    let matrix = multiply(parent, local);
    if (node.name === 'Hollow trapezoid nozzle') {
      pivot = { nozzle: true };
      matrix = identity;
    } else if (node.name?.endsWith(' wheel')) {
      pivot = { anchor: matrix, side: Math.sign(local[12]) };
      matrix = identity;
    }
    if (node.mesh !== undefined) {
      for (const primitive of asset.meshes[node.mesh].primitives) {
        if (node.name === 'Molded accordion hose') {
          hoseMaterial = asset.materials[primitive.material].pbrMetallicRoughness;
        } else {
          parts.push({ ...geometry(primitive), matrix, pivot, world: identity });
        }
      }
    }
    for (const child of node.children ?? []) walk(child, matrix, pivot);
  }
  for (const root of asset.scenes[asset.scene ?? 0].nodes) walk(root, identity);

  const hoseSpans = 28 * 7;
  const hoseSides = 28;
  const hoseIndices = new Uint16Array(hoseSpans * hoseSides * 6);
  for (let i = 0, k = 0; i < hoseSpans; i++) {
    for (let j = 0; j < hoseSides; j++) {
      const a = i * hoseSides + j;
      const b = i * hoseSides + (j + 1) % hoseSides;
      hoseIndices.set([a, b, a + hoseSides, b, b + hoseSides, a + hoseSides], k);
      k += 6;
    }
  }
  const hoseIndexBuffer = gl.createBuffer();
  gl.bindVertexArray(null);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, hoseIndexBuffer);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, hoseIndices, gl.STATIC_DRAW);
  const instances = new Map();
  function makeInstance() {
    const hoseVertices = new Float32Array((hoseSpans + 1) * hoseSides * 6);
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    const hoseBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, hoseBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, hoseVertices.byteLength, gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 24, 12);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, hoseIndexBuffer);
    const hose = {
      vao, indices: { componentType: gl.UNSIGNED_SHORT }, count: hoseIndices.length,
      material: hoseMaterial, world: identity,
    };
    return { hoseBuffer, hoseVertices, items: [...parts.map(part => ({ ...part })), hose] };
  }
  const palettes = colors ? colors.map(({ rgb }) => {
    const linear = rgb.map(value => (value / 255) ** 2.2);
    return {
      'Vermilion enamel': linear.map(value => Math.max(0.004, value)),
      'Signal red': linear.map(value => 0.07 + 0.90 * value),
    };
  }) : [
    { 'Vermilion enamel': [0.019, 0.145, 0.42], 'Signal red': [0.039, 0.30, 0.69] },
    { 'Vermilion enamel': [0.79, 0.38, 0.013], 'Signal red': [0.95, 0.63, 0.027] },
    {},
  ];
  const add = (a, b, scale = 1) => a.map((v, i) => v + b[i] * scale);
  const diff = (a, b) => add(a, b, -1);
  const normalize = v => {
    const len = Math.hypot(...v);
    return v.map(t => t / len);
  };
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const blend = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  const bezier = (a, b, c, d, t) => blend(blend(blend(a, b, t), blend(b, c, t), t),
    blend(blend(b, c, t), blend(c, d, t), t), t);
  const radii = Array.from({ length: hoseSpans + 1 }, (_, i) =>
    rig.scale * (0.142 + 0.039 * Math.pow((1 - Math.cos(i / 7 * 2 * Math.PI)) / 2, 0.63) - 0.011 * i / hoseSpans));
  const angles = Array.from({ length: hoseSides }, (_, i) => [Math.cos(i * 2 * Math.PI / hoseSides), Math.sin(i * 2 * Math.PI / hoseSides)]);

  function reshapeHose(chassis, nozzle, pose, instance) {
    const { hoseVertices, hoseBuffer } = instance;
    const forward = [Math.sin(pose.yaw), 0, Math.cos(pose.yaw)];
    const boom = pose.yaw + pose.headAngle;
    const aim = [Math.sin(boom), 0, Math.cos(boom)];
    const start = [chassis[12] + forward[0] * 0.671, 0.406, chassis[14] + forward[2] * 0.671];
    const end = [nozzle[12] + nozzle[8] * 0.025, nozzle[13] + nozzle[9] * 0.025, nozzle[14] + nozzle[10] * 0.025];
    const crest = add(blend(start, end, 0.52), forward, 0.15);
    crest[1] = 0.87 + 0.12 * (pose.headReach - rig.reachMin) + 0.11 * Math.abs(Math.sin(pose.headAngle));
    const nozzleAxis = normalize([nozzle[8], nozzle[9], nozzle[10]]);
    const curves = [
      [start, add(start, forward, 0.34), add(crest, aim, -0.22), crest],
      [crest, add(crest, aim, 0.22), add(end, nozzleAxis, -0.27), end],
    ];
    const raw = [{ point: start, distance: 0 }];
    for (const curve of curves) {
      for (let i = 1; i <= 42; i++) {
        const point = bezier(...curve, i / 42);
        const previous = raw.at(-1);
        raw.push({ point, distance: previous.distance + Math.hypot(...diff(point, previous.point)) });
      }
    }
    const total = raw.at(-1).distance;
    const centers = [];
    for (let i = 0, j = 1; i <= hoseSpans; i++) {
      const along = i / hoseSpans * total;
      while (j < raw.length - 1 && raw[j].distance < along) j++;
      const a = raw[j - 1];
      const b = raw[j];
      centers.push(blend(a.point, b.point, (along - a.distance) / (b.distance - a.distance)));
    }
    let previousSide = [Math.cos(pose.yaw), 0, -Math.sin(pose.yaw)];
    for (let i = 0, k = 0; i <= hoseSpans; i++) {
      const previous = Math.max(0, i - 1);
      const next = Math.min(hoseSpans, i + 1);
      const tangent = normalize(diff(centers[next], centers[previous]));
      const binormal = normalize(cross(tangent, previousSide));
      const side = cross(binormal, tangent);
      previousSide = side;
      const slope = (radii[next] - radii[previous]) / ((next - previous) * total / hoseSpans);
      const inv = 1 / Math.hypot(1, slope);
      for (const [a, b] of angles) {
        for (let axis = 0; axis < 3; axis++) {
          const radial = side[axis] * a + binormal[axis] * b;
          hoseVertices[k + axis] = centers[i][axis] + radial * radii[i];
          hoseVertices[k + 3 + axis] = (radial - tangent[axis] * slope) * inv;
        }
        k += 6;
      }
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, hoseBuffer);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, hoseVertices);
  }

  function prepare(poses) {
    for (const instance of instances.values()) instance.visible = false;
    for (const pose of poses) {
      const key = pose.id ?? pose.color;
      if (!instances.has(key)) instances.set(key, makeInstance());
      const instance = instances.get(key);
      instance.visible = true; instance.color = pose.color;
      if (instance.pose && ['x', 'z', 'yaw', 'leftRoll', 'rightRoll', 'headAngle', 'headReach', 'swivel', 'height', 'pitch','lift']
        .every(key => instance.pose[key] === pose[key])) continue;
      instance.pose = pose;
      // Input nozzle is in the actual 90% rig world; restore bind-space for the GLB and dynamic hose.
      const k=.90;updateInstance({...pose,mouthX:pose.x+(pose.mouthX-pose.x)/k,mouthY:pose.mouthY/k,
        mouthZ:pose.z+(pose.mouthZ-pose.z)/k},instance);
    }
  }

  function updateInstance(pose, instance) {
    const chassis = turn(pose.yaw, pose.x, 0, pose.z, rig.scale);
    const nozzle = nozzlePose(pose);
    const wheelMatrices = new Map();
    for (const part of instance.items.slice(0, -1)) {
      let anchor = chassis;
      if (part.pivot?.nozzle) anchor = nozzle;
      else if (part.pivot) {
        if (!wheelMatrices.has(part.pivot)) {
          const roll = part.pivot.side < 0 ? pose.leftRoll : pose.rightRoll;
          const rotation = turn(roll * part.pivot.side);
          wheelMatrices.set(part.pivot, multiply(multiply(chassis, part.pivot.anchor), rotation));
        }
        anchor = wheelMatrices.get(part.pivot);
      }
      part.world = multiply(anchor, part.matrix);
    }
    reshapeHose(chassis, nozzle, pose, instance);
  }

  function draw(view, depth = false) {
    const pass = depth ? shadowPass : colorPass;
    const uniforms = matrices.get(pass);
    gl.useProgram(pass);
    gl.uniformMatrix4fv(uniforms.view, false, view);
    for (const instance of instances.values()) {
      if (!instance.visible) continue;
      const color = instance.color, p0=instance.pose, k=.90;
      gl.uniform4f(uniforms.actor,p0.x*(1-k),p0.lift??0,p0.z*(1-k),k);
      for (const part of instance.items) {
        gl.uniformMatrix4fv(uniforms.object, false, part.world);
        if (!depth) {
          gl.uniform3fv(modelColor, palettes[color][part.finish] ?? part.material.baseColorFactor.slice(0, 3));
          gl.uniform1f(modelRoughness, part.material.roughnessFactor ?? 1);
          gl.uniform1f(modelMetalness, part.material.metallicFactor ?? 1);
        }
        gl.bindVertexArray(part.vao);
        if (part.indices) gl.drawElements(gl.TRIANGLES, part.count, part.indices.componentType, part.indices.byteOffset ?? 0);
        else gl.drawArrays(gl.TRIANGLES, 0, part.count);
      }
    }
  }
  return { prepare, draw };
}

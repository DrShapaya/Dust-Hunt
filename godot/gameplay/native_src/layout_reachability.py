"""Color-region reachability, computed at build time (not main thread in-game).
A component is traversable when empty or associated with one of this set of vacuums.
This conservative topological check cannot predict motor routing; campaign replays test that.
"""
def finish_sets(pixels,w,h,n):
    labels=[-1]*(w*h);tones=[];links=[];edge=set()
    for i,c in enumerate(pixels):
        if labels[i]>=0:continue
        k=len(tones);tones.append(c);links.append(set());labels[i]=k;todo=[i]
        while todo:
            j=todo.pop();x=j%w;y=j//w
            if x==0 or y==0 or x==w-1 or y==h-1:edge.add(k)
            for z in ((j-1 if x else -1),(j+1 if x<w-1 else -1),(j-w if y else -1),(j+w if y<h-1 else -1)):
                if z<0:continue
                if labels[z]<0 and pixels[z]==c:labels[z]=k;todo.append(z)
                elif labels[z]>=0 and labels[z]!=k:links[k].add(labels[z]);links[labels[z]].add(k)
    output=[]
    for mask in range(1<<n):
        def allowed(i):return tones[i]==255 or bool(mask & (1<<tones[i]))
        seen={i for i in edge if allowed(i)};todo=list(seen)
        while todo:
            j=todo.pop()
            for k in links[j]:
                if k not in seen and allowed(k):seen.add(k);todo.append(k)
        finishes=mask
        for j,c in enumerate(tones):
            if c<255 and j not in seen:finishes &= ~(1<<c)
        output.append(finishes)
    return output
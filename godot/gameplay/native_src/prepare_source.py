"""Embed the bundled, local and fixed simulation source; no dynamic filesystem API in the runtime."""
import pathlib, sys
source = pathlib.Path(sys.argv[1]).read_text(encoding="utf-8-sig")
shim = "const exports={}; const require=n=>{if(n!=='godot')throw Error('unsupported module');return {RefCounted:class{}};};"
assert ')DUST_NATIVE"' not in source
pathlib.Path(sys.argv[2]).write_text('R"DUST_NATIVE('+shim+'\n'+source+'\nexports.default;)DUST_NATIVE"',encoding="utf-8")

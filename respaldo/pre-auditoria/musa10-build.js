const fs = require("node:fs");
const read = (f) => fs.readFileSync(f, "utf8").replace(/\r/g, "");
let source = read("respaldo/MUSA.html");
function patch(a, b) {
  if (!source.includes(a)) throw Error("No se encontró " + a);
  source = source.replace(a, () => b);
}
patch(
  "<script>",
  "<script>\n" +
    [
      "genre-engine.js",
      "genre-midi.js",
      "musa-core.js",
      "studio.js",
      "soundfont.js",
      "audio.js",
    ]
      .map(read)
      .join("\n;\n") +
    "\n</script>\n<script>",
);
const catalog = JSON.parse(read("sf2-catalog.json"));
const names = catalog.banks.map((b) => [b.file, b.name]);
for (const d of catalog.duplicates)
  names.push([d.file, names.find((x) => x[0] === d.original)[1]]);
patch(
  "\ninit();",
  "\n" +
    read("musa10-update.js") +
    "\n;const sfNames=" +
    JSON.stringify(names) +
    ";\n" +
    read("sf2-panel.js") +
    "\n;init();\nComposer.start();SFPlayer.init();",
);
patch(
  'function tone(p,time,d,velocity=90,layer="lead"){',
  'function tone(p,time,d,velocity=90,layer="lead"){if(SFPlayer.play(layer,p,time,d,velocity,layer==="chord"?.38:.78))return;',
);
patch(
  "function accTone(p,time,d,v,key,level,slideFrom=null){",
  "function accTone(p,time,d,v,key,level,slideFrom=null){if(SFPlayer.play(key,p,time,d,v,level*.8,slideFrom))return;",
);
patch(
  '   <div class="buttons">\n    <button id="newSeeds"',
  read("sf2-panel.html") +
    '\n   <div class="buttons">\n    <button id="newSeeds"',
);
patch("Escala urbana (10)", "Escala / modo");
patch("8 GÉNEROS", "23 PERFILES");
patch(
  'const G=GENRES[S.genre],gh=el("genreHint");',
  'if(Composer.describe())return;const G=GENRES[S.genre],gh=el("genreHint");',
);
patch(
  "const g=GENRES[e.target.value];stop();S.genre=e.target.value;",
  'const g=GENRES[e.target.value];stop();S.genre=e.target.value;if(el("engine").value!=="genre"){Composer.describe();newSeeds();refresh(false);return}',
);
patch(
  "notes:S.notes,bars:S.bars,name:S.name,key:S.key",
  "genre:S.genre,notes:S.notes,bars:S.bars,name:S.name,key:S.key",
);
patch(
  "1/32 · Fina</option>",
  '1/32 · Fina</option><option value="tri">Tresillo</option>',
);
patch(
  'RHYTHM.grid=e.target.value==="0.5"?.5:1',
  'RHYTHM.grid=e.target.value==="tri"?160/Composer.unit():+e.target.value',
);
patch(
  'div=RHYTHM.grid===1?"1/16":"1/32"',
  'div=el("rhythmGrid").value==="tri"?"tresillos":RHYTHM.grid===1?"1/16":"1/32"',
);
patch(
  "notes.map(n=>({...n,s:clamp(snapRhythm(n.s),0,end-.25)}))",
  "notes.map(n=>n.locked?n:({...n,s:clamp(snapRhythm(n.s),0,end-.25)}))",
);
patch(
  'el("newSeeds").onclick=newSeeds',
  'el("newSeeds").onclick=()=>{if(el("engine").value!=="genre"&&S.ideas[0]?.project?.o.seed===+el("seed").value)el("seed").value=+el("seed").value+1;newSeeds()}',
);
patch(
  'el("accOn_"+k).onchange=e=>{ACC.enabled[k]=e.target.checked;stop();',
  'el("accOn_"+k).onchange=e=>{ACC.enabled[k]=e.target.checked;stop();if(k==="drums")rebuildAccLayers();',
);
patch(
  'el("selectedLabel").textContent=n?',
  'if(n){el("dynamic").value=n.v;el("dynamic").nextElementSibling.value=n.v}el("selectedLabel").textContent=n?',
);
patch(
  "chords:clone(S.chords),bars:S.bars",
  "chords:clone(S.chords),settings:Composer.settings(),bars:S.bars",
);
patch(
  "const old=preserveLocked?S.chords.find(x=>x.s===b*16&&x.locked):null;",
  "const group=S.chords.filter(x=>Math.floor(x.s/16)===b);if(preserveLocked&&group.some(x=>x.locked)){list.push(...group);continue}const old=null;",
);
patch(
  '<div class="buttons">\n    <button id="newSeeds"',
  read("musa10-panel.html") +
    '\n<div class="buttons">\n    <button id="newSeeds"',
);
patch(
  "4 compases</option>",
  '4 compases</option><option value="8">8 compases</option><option value="16">16 compases</option><option value="32">32 compases</option>',
);
patch(
  "function newSeeds(){",
  'function newSeeds(){if(el("engine").value!=="genre")return Composer.generate();',
);
patch(
  "const idea=S.ideas[i];if(!idea)return;stop();history();",
  "const idea=S.ideas[i];if(!idea)return;if(idea.project)return Composer.apply(idea);stop();history();",
);
patch(
  'play(idea.notes,"idea"+i,idea.bars,[],el("auditionWithChords").checked&&idea.kind!=="poly");',
  'play(idea.notes,"idea"+i,idea.bars,Composer.preview(idea),el("auditionWithChords").checked&&idea.kind!=="poly",idea.map);',
);
patch(
  "if(!extras.length&&withChords){",
  "if(withChords&&(!extras.length||extras.every(x=>x.previewBass))){",
);
patch(
  "function rebuildAccLayers(){",
  'function rebuildAccLayers(){if(el("engine").value!=="genre"&&S.chords.length)return Composer.layers();',
);
patch(
  "accSafe(methods[k](plan,v),end)",
  "methods[k]?accSafe(methods[k](plan,v),end):Composer.extra(k,v)",
);
patch(
  "function refresh(center=false){",
  'function refresh(center=false){if(S.chords.length&&el("engine").value!=="genre")rebuildAccLayers();',
);
patch(
  "function makeTransportQueue(notes,bars,extras,withChords=false){",
  "function makeTransportQueue(notes,bars,extras,withChords=false,cycle=S.chords){",
);
patch(
  "S.chords.filter(c=>c.s<bars*16).forEach(ch=>{\n   ch.voicing.forEach((p,i)=>q.push",
  "cycle.filter(c=>c.s<bars*16).forEach(ch=>{\n   ch.voicing.forEach((p,i)=>q.push",
);
patch(
  "async function play(notes,source,bars,extras=[],withChords=false){",
  "async function play(notes,source,bars,extras=[],withChords=false,cycle=S.chords){",
);
patch(
  "makeTransportQueue(notes,bars,extras,withChords);",
  "makeTransportQueue(notes,bars,extras,withChords,cycle);",
);
patch(
  "const stepSec=60/S.bpm/4,",
  "const stepSec=60/S.bpm*Composer.unit()/480,",
);
patch(
  "return q.sort((a,b)=>a.s-b.s",
  'for(const e of q)if(e.type!=="click")Object.assign(e,Composer.timed(e),{micro:0});return q.sort((a,b)=>a.s-b.s',
);
patch(
  "const x=gridX(n.s),y=rowY(n.p)+1.1,nw=Math.max(4,n.d*cellW-1);",
  "const z=Composer.timed(n),x=gridX(z.s),y=rowY(n.p)+1.1,nw=Math.max(1,z.d*cellW-1);",
);
patch(
  "c.fillRect(gridX(n.s)+.7,rowY(n.p)+2,Math.max(3,n.d*cellW-1.4),RH-4)",
  "const z=Composer.timed(n);c.fillRect(gridX(z.s)+.7,rowY(n.p)+2,Math.max(1,z.d*cellW-1.4),RH-4)",
);
patch(
  "const hit=findNote(step,p);",
  "const hit=findNote(Composer.rawTime(step),p);",
);
patch(
  "if(RHYTHM.countIn)for(let s=-16;s<0;s+=4)",
  "const beat=16/Composer.meter()[0];if(RHYTHM.countIn)for(let s=-16;s<0;s+=beat)",
);
patch(
  "if(RHYTHM.click)for(let s=0;s<bars*16;s+=4)",
  "if(RHYTHM.click)for(let s=0;s<bars*16;s+=beat)",
);
patch(
  "audio.currentTime-S.playing.start",
  "audio.currentTime-(audio.outputLatency||audio.baseLatency||0)-S.playing.start",
);
patch(
  "const a=audioInit(),f=440*Math.pow(2,(p-69)/12),vel=clamp(v/127",
  "key=Composer.sound(key);const a=audioInit(),f=440*Math.pow(2,(p-69)/12),vel=clamp(v/127",
);
patch(
  'c.fillStyle=n.id===S.selected?"#f7f1e6":n.role==="chord"?"#6f9e8c":n.locked?"#7ba5ac":"#dcb181";',
  'c.fillStyle=n.id===S.selected?"#f7f1e6":Composer.color(n);',
);
patch(
  "if(nw>26){c.fillStyle=",
  'c.fillStyle="#0006";c.fillRect(x,y+10,nw*n.v/127,2);if(nw>26){c.fillStyle=',
);
patch(
  "c.fillText(midiName(n.p),x+4,y+10)",
  "c.fillText(Composer.label(n,nw),x+4,y+10)",
);
patch(
  "const n=selectedNote();if(!n)return;stop();history();",
  'const n=selectedNote();if(!n)return;if(n.locked)return setStatus("Desbloquea la nota para editarla.");stop();history();',
);
patch("const methods={bass:accBass", "const methods={bass:accBass");
patch(
  "const accVariants=k=>GENRES",
  'const accVariants=k=>el("engine").value!=="genre"&&k!=="drums"?Composer.variants:GENRES',
);
patch(
  'el("accOn_"+k).onchange=',
  'Composer.regenButton(card,k);el("accOn_"+k).onchange=',
);
patch(
  "function midiBytes(notes=S.notes,bpm=S.bpm,bars=S.bars,ch=0){",
  'function midiBytes(notes=S.notes,bpm=S.bpm,bars=S.bars,ch=0){return Composer.midi([{name:"MUSA",notes,ch}],bpm)}\nfunction previousMidi(notes,bpm,bars,ch){',
);
patch(
  "function multiMidiBytes(tracks,bpm,bars){",
  "function multiMidiBytes(tracks,bpm,bars){return Composer.midi(tracks,bpm)}\nfunction previousMulti(tracks,bpm,bars){",
);
source = source
  .replace(
    /function previousMidi[^]*?function multiMidiBytes/,
    "function multiMidiBytes",
  )
  .replace(
    /function previousMulti[^]*?function downloadMidi/,
    "function downloadMidi",
  );
patch(
  "const a=JSON.parse(localStorage.getItem",
  "const a=JSON.parse(localStorage.getItem",
);
const split = source.indexOf("const S={");
source =
  source.slice(0, split) +
  source
    .slice(split)
    .replace(/\b256\b/g, "512")
    .replaceAll("S.bars<16", "S.bars<32")
    .replaceAll(",1,16)", ",1,32)")
    .replaceAll("llegó a 16", "llegó a 32");
patch("MIN=36,MAX=96", "MIN=12,MAX=112");
patch(
  "cursor:S.cursor,chords:S.chords",
  "cursor:S.cursor,settings:Composer.settings(),chords:S.chords",
);
patch(
  "function syncSettings(){",
  "function syncSettings(){if(S.settings){Composer.restore(S.settings);delete S.settings}",
);
patch(
  "S.selected=null;syncSettings();rebuildAccLayers();",
  "S.selected=null;syncSettings();rebuildAccLayers();",
);
fs.writeFileSync("MUSA HTML/MUSA.html", source);
fs.writeFileSync("MUSA.html", source);

"use strict";
const $=id=>document.getElementById(id);
const video=$("video"), list=$("lines"), input=$("movieFile");
const fileTypes=["mp4","mov","m4v","webm","mkv"];
const isLocal=["localhost","127.0.0.1","[::1]"].includes(location.hostname);
$("local").hidden=!isLocal;
if(!isLocal)$("detail").textContent="视频将发送至当前网站的字幕服务。请仅导入已获授权的视频。";

let current=null, blobURL="", aborter=null, generation=0, track=null;
let ready=false, rows=[], selected=null, manualUntil=0, frame=0;
const preferStill=matchMedia("(prefers-reduced-motion: reduce)");
const type=file=>file.name.split(".").pop().toLowerCase();
function pick(){input.click();}
$("choose").onclick=$("replace").onclick=pick;
input.onchange=()=>{
  const file=input.files[0];
  input.value="";
  if(file)openFile(file);
};

function showHomeError(message){
  $("homeError").textContent=message;
  $("homeError").hidden=false;
}

function resetRows(){
  if(track){
    track.mode="hidden";
    for(const cue of Array.from(track.cues||[]))track.removeCue(cue);
    track.mode="disabled";
  }
  rows=[];selected=null;ready=false;manualUntil=0;
  list.replaceChildren();
  $("save").hidden=true;
  $("fallback").hidden=true;
  $("fallback").textContent="";
}

function release(){
  generation++;
  aborter?.abort();
  aborter=null;
  cancelAnimationFrame(frame);
  video.onloadedmetadata=video.onerror=null;
  video.pause();
  resetRows();
  video.removeAttribute("src");
  video.load();
  if(blobURL)URL.revokeObjectURL(blobURL);
  current=null;blobURL="";
  $("name").textContent="";
  $("name").removeAttribute("title");
  $("homeError").hidden=true;
  $("fileError").hidden=true;
  $("error").hidden=true;
}

function home(message=""){
  release();
  $("review").hidden=true;
  $("home").hidden=false;
  if(message)showHomeError(message);
  $("choose").focus({preventScroll:true});
}
$("backHome").onclick=()=>home();

function showError(message,canRetry=true){
  ready=false;
  $("empty").hidden=$("progress").hidden=$("save").hidden=true;
  $("state").textContent=rows.length?"未完成":"";
  $("error").hidden=false;
  $("error").querySelector("p").textContent=message;
  $("retry").hidden=!canRetry;
}

function openFile(file){
  const fail=msg=>{
    if(!current)return showHomeError(msg);
    $("fileError").textContent=msg;
    $("fileError").hidden=false;
  };
  if(!fileTypes.includes(type(file))||file.name.lastIndexOf(".")<0)return fail("请选择 MP4、MOV、M4V、WebM 或 MKV 视频。");
  if(!file.size||file.size>4*1024**3)return fail("请选择不超过 4 GiB 的非空视频。");
  if(location.protocol==="file:")return fail("请从字幕服务打开本页。");
  release();
  current=file;
  const stamp=generation;
  $("home").hidden=true;
  $("review").hidden=false;
  $("name").textContent=file.name;
  $("name").title=file.name;
  $("empty").hidden=false;
  $("empty").querySelector(".spinner").hidden=false;
  $("message").textContent="正在打开视频…";
  $("state").textContent="";
  $("progress").hidden=true;
  window.scrollTo(0,0);
  blobURL=URL.createObjectURL(file);
  video.onerror=()=>{
    if(stamp===generation)home("此视频无法播放，请改用 H.264 编码的 MP4 视频。");
  };
  video.onloadedmetadata=()=>{
    if(stamp!==generation)return;
    video.onloadedmetadata=null;
    if(!video.videoWidth)return home("没有找到可播放的画面，请选择其他视频。");
    if(Number.isFinite(video.duration)&&video.duration>10800.01)
      return home("这段视频超过 3 小时，本次未开始分析。");
    analyze();
  };
  video.src=blobURL;
  video.load();
}

function insert(data){
  const row=Subtitles.cue(data);
  const at=Subtitles.nextIndex(rows,row.start);
  if(at&&rows[at-1].start===row.start&&rows[at-1].end===row.end)return;
  const btn=document.createElement("button");
  btn.className="cue";
  const when=document.createElement("span"), content=document.createElement("span");
  when.className="when";
  when.textContent=Subtitles.stamp(row.start);
  content.className="content";
  if(row.source==="lip"){
    const label=document.createElement("span");
    label.className="inferred";label.textContent="唇语推测";content.append(label);
  }
  content.append(document.createTextNode(row.text));
  btn.append(when,content);
  btn.title="从 "+when.textContent+" 播放";
  btn.onclick=()=>{
    manualUntil=0;
    video.currentTime=row.start/1000;
    sync();
    video.play().catch(()=>{});
  };
  list.insertBefore(btn,list.children[at]||null);
  row.btn=btn;
  rows.splice(at,0,row);
  if(typeof VTTCue==="function"&&video.addTextTrack){
    try{
      if(!track||!Array.from(video.textTracks).includes(track))
        track=video.addTextTrack("subtitles","中文字幕","zh-CN");
      if(rows.length===1)track.mode="showing";
      const cue=new VTTCue(row.start/1000,row.end/1000,Subtitles.playerText(row));
      cue.align="center";
      track.addCue(cue);
    }catch{
      if(track)track.mode="disabled";
      track=null;
    }
  }
}

function sync(){
  const i=Subtitles.active(rows,Math.round(video.currentTime*1000));
  const row=rows[i]||null;
  if(!track){
    $("fallback").hidden=!row;
    if(selected!==row)$("fallback").textContent=row?Subtitles.caption(row):"";
  }
  if(selected===row)return;
  selected?.btn.removeAttribute("aria-current");
  selected=row;
  if(!row)return;
  row.btn.setAttribute("aria-current","true");
  if(performance.now()<manualUntil)return;
  const bounds=list.getBoundingClientRect(),r=row.btn.getBoundingClientRect();
  if(r.top<bounds.top+4||r.bottom>bounds.bottom-4){
    list.scrollTo({top:list.scrollTop+r.top-bounds.top-(bounds.height-r.height)*.45,
      behavior:preferStill.matches||video.seeking?"instant":"smooth"});
  }
}
function animate(){
  sync();
  if(!video.paused&&!video.ended)frame=requestAnimationFrame(animate);
}
video.onplay=()=>{cancelAnimationFrame(frame);animate();};
video.onpause=()=>{cancelAnimationFrame(frame);sync();};
video.onseeking=video.onseeked=video.ontimeupdate=sync;
for(const name of ["wheel","touchstart","pointerdown"])list.addEventListener(name,()=>{
  manualUntil=performance.now()+2600;
},{passive:true});

function receive(data){
  if(data.event==="progress"){
    const percent=Math.min(99,Math.max(0,Number(data.percent)||0));
    $("state").textContent="正在分析 "+percent+"%";
    $("progress").value=percent;
    return;
  }
  if(!Array.isArray(data.cues))throw Error("没有接收到完整字幕。");
  if(data.event==="done"){
    const final=Subtitles.finalRows(data);
    const matches=final.length===rows.length&&final.every((r,i)=>
      r.start===rows[i].start&&r.end===rows[i].end&&r.text===rows[i].text&&r.source===rows[i].source);
    if(!matches){
      resetRows();
      for(const r of final)insert(r);
    }
    ready=true;
    $("progress").hidden=true;
    $("state").textContent=rows.length?rows.length+" 条":"已完成";
    $("save").hidden=!rows.length;
    $("empty").querySelector(".spinner").hidden=true;
    $("message").textContent=rows.length?"":"没有检测到清晰的人声或可辨读的连续唇动。";
  }else{
    for(const r of data.cues)insert(r);
  }
  $("empty").hidden=!!rows.length;
  sync();
}

async function analyze(){
  if(!current)return;
  aborter?.abort();
  const controller=new AbortController(),file=current;
  aborter=controller;
  resetRows();
  $("error").querySelector("p").textContent="";
  $("error").hidden=true;
  $("progress").removeAttribute("value");
  $("progress").hidden=$("empty").hidden=$("empty").querySelector(".spinner").hidden=false;
  $("message").textContent="正在生成同步字幕…";
  $("state").textContent="正在分析";
  try{
    const res=await fetch("/api/subtitles",{method:"POST",signal:controller.signal,
      headers:{"Content-Type":"application/octet-stream","X-LipScope":"1","X-Video-Format":type(file)},
      body:file,credentials:"same-origin",cache:"no-store",redirect:"error",mode:"same-origin"});
    if(aborter!==controller)return;
    if(!res.ok){
      const problem=await res.json().catch(()=>null);
      throw Error(problem?.message||"字幕服务无法处理该视频，请稍后重试。");
    }
    if(!res.headers.get("content-type")?.includes("application/x-ndjson"))throw Error("字幕服务尚未连接。");
    await Subtitles.stream(res.body,item=>{if(aborter===controller)receive(item);});
  }catch(e){
    if(aborter===controller&&!controller.signal.aborted){
      showError(e instanceof TypeError||e instanceof SyntaxError?"字幕服务连接中断，请稍后重试。":e.message);
    }
  }finally{if(aborter===controller)aborter=null;}
}
$("retry").onclick=analyze;
$("save").onclick=()=>{
  if(!ready||!current||!rows.length)return;
  const data=new Blob(["\uFEFF",Subtitles.srt(rows)],{type:"application/x-subrip;charset=utf-8"});
  const a=document.createElement("a");
  a.href=URL.createObjectURL(data);
  a.download=current.name.replace(/\.[^.]+$/,"")+".srt";
  a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),30000);
};

window.addEventListener("dragover",e=>{
  e.preventDefault();
  if(!current)$("drop").classList.add("drag");
});
window.addEventListener("dragleave",e=>{if(!e.relatedTarget)$("drop").classList.remove("drag");});
window.addEventListener("drop",e=>{
  e.preventDefault();
  $("drop").classList.remove("drag");
  const files=e.dataTransfer.files;
  if(files.length===1)openFile(files[0]);
  else if(!current)showHomeError("请一次拖入一个视频。");
  else{
    $("fileError").textContent="请一次拖入一个视频。";
    $("fileError").hidden=false;
  }
});
window.addEventListener("pagehide",()=>release());
window.addEventListener("pageshow",e=>{if(e.persisted)home();});

"use strict";

// The interface uses millisecond positions on the original video's time axis.
const Subtitles=(()=>{
  const pad=(value,size=2)=>String(value).padStart(size,"0");
  function stamp(value,subrip=false){
    const t=Math.max(0,Math.floor(value)), seconds=Math.floor(t/1000);
    const hours=Math.floor(seconds/3600);
    const head=hours||subrip?pad(hours)+":":"";
    return head+pad(Math.floor(seconds/60)%60)+":"+pad(seconds%60)+(subrip?","+pad(t%1000,3):"");
  }
  function cue(data){
    if(!data||!Number.isSafeInteger(data.start)||!Number.isSafeInteger(data.end)||
      data.start<0||data.end<=data.start||!["voice","lip"].includes(data.source)||
      typeof data.text!=="string"||!data.text.trim()) throw Error("字幕数据不完整，请重新分析。");
    const text=data.text.replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g," ").trim();
    if(!text)throw Error("字幕文字为空，请重新分析。");
    return {start:data.start,end:data.end,source:data.source,text};
  }
  function finalRows(data){
    if(!Number.isSafeInteger(data.duration)||data.duration<=0||!Array.isArray(data.cues))
      throw Error("字幕数据不完整，请重新分析。");
    const result=data.cues.map(cue);
    if(result.some((r,i)=>r.end>data.duration||(i>0&&result[i-1].end>r.start)))
      throw Error("字幕时间异常，请重新分析。");
    return result;
  }
  function caption(row){
    return (row.source==="lip"?"【唇语推测】":"")+row.text;
  }
  function playerText(row){
    const safe=caption(row).replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;");
    return row.source==="lip"?"<c.lip>"+safe+"</c>":safe;
  }
  function srt(rows){
    return rows.map((r,i)=>[i+1,stamp(r.start,true)+" --> "+stamp(r.end,true),
      caption(r).replaceAll("<","＜").replaceAll(">","＞"),""].join("\r\n")).join("\r\n")+"\r\n";
  }
  function nextIndex(rows,t){
    let a=0,b=rows.length;
    while(a<b){
      const m=Math.floor((a+b)/2);
      if(rows[m].start<=t)a=m+1;
      else b=m;
    }
    return a;
  }
  function active(rows,t){
    const i=nextIndex(rows,t)-1;
    return i>=0&&rows[i].end>t?i:-1;
  }
  async function stream(body,receive){
    if(!body?.getReader)throw Error("浏览器暂不支持字幕流，请使用较新版本的浏览器。");
    const reader=body.getReader(),decoder=new TextDecoder("utf-8",{fatal:true});
    let rest="",complete=false;
    try{
      while(!complete){
        const {value,done}=await reader.read();
        rest+=decoder.decode(value,{stream:!done});
        const lines=rest.split("\n");
        rest=done?"":lines.pop();
        for(const line of lines){
          if(!line.trim())continue;
          const data=JSON.parse(line);
          if(data.event==="error")throw Error(data.message||"分析未完成。");
          if(!["progress","partial","done"].includes(data.event))throw Error("无法读取字幕数据。");
          receive(data);
          if(data.event==="done"){complete=true;break;}
        }
        if(done)break;
      }
      if(!complete)throw Error("字幕接收中断，请重新分析。");
    }finally{
      if(!complete)await reader.cancel().catch(()=>{});
      reader.releaseLock();
    }
  }
  return {stamp,cue,finalRows,caption,playerText,srt,nextIndex,active,stream};
})();
if(typeof module!=="undefined")module.exports=Subtitles;

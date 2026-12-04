const compact=s=>String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase().slice(0,5);
export function label(cue,index){
 if(cue.role==='imag_overlay'&&/^IMAG MIX\s+/i.test(cue.name))return `IMAG\nMIX\n${cue.name.replace(/^IMAG MIX\s+/i,'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase().slice(0,5)}`;
 const vj=cue.name.match(/^VJ(\d{3})\s+(.+)/i);
 if(vj){const words=vj[2].split(/\s+/).filter(Boolean);return `VJ${vj[1]}\n${words[0]?.slice(0,6).toUpperCase()||''}${words[1]?`\n${words[1].slice(0,5).toUpperCase()}`:''}`;}
 if(cue.role==='input')return /SDI\s*([13])/i.test(cue.name)?`IMAG\nLIVE\nSDI${cue.name.match(/SDI\s*([13])/i)[1]}`:`IN${index+1}\nINPUT\nSTART`;
 const name=cue.name.normalize('NFD').replace(/[\u0300-\u036f]/g,'');let parts;
 const emergency=[[/Veranstaltungsabbruch/i,'ABBR.','BETR.'],[/Vermisstes Kind/i,'KIND','SUCH.'],[/Drohung/i,'DROH.','RAEUM'],[/Beschallung/i,'TON','AUS'],[/sicherheitsrelevanter/i,'SYST.','RAEUM'],[/Barrierensystem/i,'BARR.','STOP'],[/Gefahrstoff/i,'STOFF','RAEUM'],[/Gewitter/i,'BLITZ','RAEUM'],[/Brand|Explosion/i,'BRAND','RAEUM'],[/Hoher Druck/i,'DRUCK','STOP'],[/Starker Wind/i,'WIND','TEIL'],[/VIP-Podest/i,'VIP','TEIL'],[/Sturm/i,'STURM','RAEUM'],[/Unerwartetes.*Teil/i,'EREIG','TEIL'],[/Unerwartetes.*Voll/i,'EREIG','RAEUM'],[/Wiederaufnahme/i,'WEIT.','BETR.']];
 if(cue.role==='emergency')parts=emergency.find(([pattern])=>pattern.test(name))?.slice(1);
 const songs=[[/buena.*macarena.*extended/i,'MACAR','EXT.'],[/buena.*macarena.*single/i,'MACAR','SINGL'],[/i got a girl/i,'GOT A','GIRL'],[/give it up/i,'GIVE','IT UP'],[/gimme hope/i,'GIMME','JOANN'],[/sweet like cola/i,'SWEET','COLA'],[/mambo.*extended/i,'MAMBO','EXT.'],[/mambo/i,'MAMBO','NO.5'],[/scatman/i,'SCAT.','HATMN'],[/hit the road/i,'ROAD','JACK'],[/lou.bega.generic/i,'LOU','GENER']];
 if(!parts)parts=songs.find(([pattern])=>pattern.test(name))?.slice(1);
 const friday=[[/INTRO.*VAMOS.*LONG/i,'INTRO','VAMOS L'],[/INTRO.*VAMOS.*SHORT/i,'INTRO','VAMOS S'],[/BAILANDO/i,'BAILA','LOONA'],[/MAMA MARIA/i,'MAMA','MARIA'],[/SOMEWHERE/i,'SOME','WHERE'],[/LOONA LOGO WHITE/i,'LOGO','WEISS'],[/LOONA LOGO BLACK/i,'LOGO','SCHW.'],[/LOONA LOGO/i,'LOGO','LOONA'],[/Discoball.*Side/i,'DISCO','SIDE'],[/yellow_blue/i,'GELB','BLAU'],[/yellow.*2688/i,'GELB','WALL'],[/purple_blue/i,'LILA','BLAU'],[/purple_yellow/i,'LILA','GELB'],[/Background video Boney/i,'BONEY','BG'],[/BONEY M XPERIENCE/i,'BONEY','LOGO'],[/Logo Boney/i,'BONEY','LOGO']];
 if(!parts)parts=friday.find(([pattern])=>pattern.test(name))?.slice(1);
 if(!parts&&/^(?:Laser Head|Laser Logo|Smileys|Glass Logo)/i.test(name)){
  const kind=/^Laser Head/i.test(name)?'HEAD':/^Laser Logo/i.test(name)?'LOGO':/^Smileys/i.test(name)?'SMILE':'GLASS';
  const energy=/pump/i.test(name)?'P':/stro[bb]?e/i.test(name)?'S':/impulse/i.test(name)?'I':'C';
  const shot=/close/i.test(name)?'CLO':/fish/i.test(name)?'FIS':/totale/i.test(name)?'TOT':/loop/i.test(name)?'LOO':/side/i.test(name)?'SID':'MAI';parts=[kind,energy+'-'+shot];
 }
 if(!parts&&/^[A-Z]_/.test(name)){
  const clean=name.replace(/^[A-Z]_/,''),tokens=clean.split(/[_-]+/);let title=tokens[0],variant=tokens.slice(1).join('-');
  const tunnel=title.match(/^Tunnel(\d*)$/i);if(tunnel)title='TUN'+tunnel[1];
  const stop=title.match(/^StopMotion(\d*)$/i);if(stop){title='STOPM';variant=stop[1]||variant;}
  if(/^Geometric$/i.test(title))title='GEOM';
  const colors={'darkblue':'D.BLU','lightblue':'L.BLU','blue-yellow':'B-Y','yellow-pink':'Y-P','red-mint':'R-M','yellow':'YELL.','blue':'BLUE','mint':'MINT','pink':'PINK','red':'RED'};
  parts=[title,colors[variant.toLowerCase()]||variant].filter(Boolean).map(compact);
 }
 if(!parts){
  const clean=name.replace(/SFF26[_ -]*/gi,'').replace(/\.[a-z0-9]{2,5}$/i,'').replace(/^(?:MARK|MEDUN)[_ -]+/i,'').replace(/[_|()[\]-]+/g,' ').replace(/\b(?:dxv|normal|quality|alpha|1080p|2160p)\b/gi,'').replace(/^\d+\s*/,'').trim();
  const words=clean.split(/\s+/).filter(Boolean);parts=(words.length>2?[words[0],words.at(-1)]:words).map(compact);
 }
 const prefix=cue.role==='main'?'M':cue.role==='emergency'?'N':cue.role==='main_overlay'?'OM':cue.role==='imag_overlay'?'OI':'I';
 return `${prefix}${index+1}\n${parts.join('\n')}`;
}

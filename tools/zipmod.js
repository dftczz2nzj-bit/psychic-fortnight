var T=new Uint32Array(256);
for(var n=0;n<256;n++){var c=n;for(var k=0;k<8;k++)c=c&1?(0xEDB88320^(c>>>1)):(c>>>1);T[n]=c>>>0;}
function crc32(u8){var c=0xFFFFFFFF;for(var i=0;i<u8.length;i++)c=T[(c^u8[i])&255]^(c>>>8);return(c^0xFFFFFFFF)>>>0;}
function buildZip(list){
  var parts=new Array(), cen=new Array(), off=0, enc=new TextEncoder(), csize=0;
  list.forEach(function(e){
    var nm=enc.encode(e.name), L=e.u8.length;
    var h=new DataView(new ArrayBuffer(30));
    h.setUint32(0,0x04034b50,true);h.setUint16(4,20,true);h.setUint16(6,0x0800,true);h.setUint16(8,0,true);h.setUint16(10,0,true);h.setUint16(12,0x21,true);
    h.setUint32(14,e.crc,true);h.setUint32(18,L,true);h.setUint32(22,L,true);h.setUint16(26,nm.length,true);h.setUint16(28,0,true);
    parts.push(h.buffer,nm,e.u8);
    var d=new DataView(new ArrayBuffer(46));
    d.setUint32(0,0x02014b50,true);d.setUint16(4,20,true);d.setUint16(6,20,true);d.setUint16(8,0x0800,true);d.setUint16(10,0,true);d.setUint16(12,0,true);d.setUint16(14,0x21,true);
    d.setUint32(16,e.crc,true);d.setUint32(20,L,true);d.setUint32(24,L,true);d.setUint16(28,nm.length,true);d.setUint16(30,0,true);d.setUint16(32,0,true);d.setUint16(34,0,true);d.setUint16(36,0,true);d.setUint32(38,0,true);d.setUint32(42,off,true);
    cen.push(d.buffer,nm); csize+=46+nm.length; off+=30+nm.length+L;
  });
  var z=new DataView(new ArrayBuffer(22));
  z.setUint32(0,0x06054b50,true);z.setUint16(4,0,true);z.setUint16(6,0,true);z.setUint16(8,list.length,true);z.setUint16(10,list.length,true);z.setUint32(12,csize,true);z.setUint32(16,off,true);z.setUint16(20,0,true);
  return new Blob(parts.concat(cen,[z.buffer]),{type:'application/zip'});
}

import test from "node:test";
import assert from "node:assert/strict";
import { normalizeMusicSearch, toPlainText } from "../server/catalog.js";
const track=(overrides={})=>({id:"dQw4w9WgXcQ",title:"Never Gonna Give You Up",item_type:"song",artists:[{name:"Rick Astley"}],album:{name:"Whenever You Need Somebody"},duration:{text:"3:33",seconds:213},thumbnails:[{url:"https://example.test/small.jpg",width:120},{url:"https://example.test/large.jpg",width:544}],...overrides});

test("toPlainText handles primitive and parsed text",()=>{assert.equal(toPlainText(" Song title "),"Song title");assert.equal(toPlainText(42),"42");assert.equal(toPlainText({text:" Artist "}),"Artist");assert.equal(toPlainText({toString:()=>"Rendered title"}),"Rendered title");assert.equal(toPlainText(null),"");});
test("normalizes parsed YouTube Music song rows",()=>{assert.deepEqual(normalizeMusicSearch({songs:{contents:[track()]}}),[{id:"dQw4w9WgXcQ",title:"Never Gonna Give You Up",artist:"Rick Astley",album:"Whenever You Need Somebody",artworkUrl:"https://example.test/large.jpg",duration:"3:33",durationSec:213,source:"YouTube Music"}]);});
test("drops invalid, duplicate and non-song rows",()=>{const result=normalizeMusicSearch({songs:{contents:[track(),track({title:"Duplicate"}),track({id:"short"}),track({id:"abcdefghijl",item_type:"video"})]}});assert.equal(result.length,1);assert.equal(result[0].id,"dQw4w9WgXcQ");});
test("uses safe fallbacks for incomplete metadata",()=>{const [result]=normalizeMusicSearch({songs:{contents:[{id:"dQw4w9WgXcQ",title:{text:"A title"},artists:[],thumbnails:[{url:"http://invalid.test/art.jpg",width:100}]}]}});assert.equal(result.artist,"Artis tidak diketahui");assert.equal(result.artworkUrl,"");assert.equal(result.durationSec,null);});
test("caps normalized results",()=>{const rows=Array.from({length:5},(_,i)=>track({id:`abcdefghij${i}`,title:`Song ${i}`}));assert.equal(normalizeMusicSearch({songs:{contents:rows}},3).length,3);});

test("normalizes album, artist and playlist search rows", () => {
  for (const [type, row] of [
    ["album", { browse_id: "MPREb_album", title: "Album title", artists: [{ name: "Artist" }], thumbnails: [{ url: "https://example.test/album.jpg", width: 300 }] }],
    ["artist", { browse_id: "UCartist", title: "Artist name", subtitle: "1.2M subscribers" }],
    ["playlist", { playlist_id: "PLplaylist", title: "Playlist title", author: { name: "Curator" } }],
  ]) {
    const shelf = type === "album" ? "albums" : type === "artist" ? "artists" : "playlists";
    const [result] = normalizeMusicSearch({ [shelf]: { contents: [row] } }, type);
    assert.equal(result.kind, type);
    assert.equal(result.title, row.title);
    assert.ok(result.url.startsWith("https://music.youtube.com/"));
  }
});
test("does not mix search categories or duplicate entities", () => {
  const row = { browse_id: "UCartist", title: "Artist name" };
  const result = normalizeMusicSearch({ artists: { contents: [row, row] }, albums: { contents: [row] } }, "artist");
  assert.equal(result.length, 1);
  assert.deepEqual(normalizeMusicSearch({ artists: { contents: [row] } }, "album"), []);
});

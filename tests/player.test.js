import test from "node:test";
import assert from "node:assert/strict";
import { YouTubeEmbedPlayer } from "../public/js/player.js";

test("player initializes once and loads a selected video once",async()=>{
  const calls=[];const oldWindow=globalThis.window;const oldDocument=globalThis.document;
  class FakePlayer{constructor(_element,options){options.events.onReady({target:this});}loadVideoById(id){calls.push(["load",id]);}getPlayerState(){return 1;}pauseVideo(){}playVideo(){}seekTo(){}setVolume(){}mute(){}unMute(){}getCurrentTime(){return 12;}getDuration(){return 180;}}
  globalThis.window={YT:{Player:FakePlayer,PlayerState:{PLAYING:1}},location:{origin:"http://localhost"},setTimeout,clearTimeout};
  globalThis.document={getElementById:()=>({id:"youtube-player"})};
  try{const player=new YouTubeEmbedPlayer("youtube-player");await player.load("dQw4w9WgXcQ");assert.deepEqual(calls,[["load","dQw4w9WgXcQ"]]);assert.equal(player.getCurrentTime(),12);assert.equal(player.getDuration(),180);await assert.rejects(()=>player.load("bad-id"),/ID video YouTube tidak valid/);}
  finally{if(oldWindow===undefined)delete globalThis.window;else globalThis.window=oldWindow;if(oldDocument===undefined)delete globalThis.document;else globalThis.document=oldDocument;}
});

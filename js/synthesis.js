/*! ZzFX v1.4.1 · buildSamples, browser adapter by the Mirror Tide project.
 * https://github.com/KilledByAPixel/ZzFX/tree/7e0cd48da2c1cb6b16b4a7ad7e87bf3f0cf321b8
MIT License

Copyright (c) 2019 Frank Force

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
*/
'use strict';
(function(T){
  // 只移植采样函数。音频设备和单次播放由本游戏管理，启动时不会主动开启设备。
  const bank={
    sampleRate:44100,
    buildSamples: function
    (
        volume = 1,
        randomness = .05,
        frequency = 220,
        attack = 0,
        sustain = 0,
        release = .1,
        shape = 0,
        shapeCurve = 1,
        slide = 0,
        deltaSlide = 0,
        pitchJump = 0,
        pitchJumpTime = 0,
        repeatTime = 0,
        noise = 0,
        modulation = 0,
        bitCrush = 0,
        delay = 0,
        sustainVolume = 1,
        decay = 0,
        tremolo = 0,
        filter = 0
    )
    {
        // init parameters
        let sampleRate = this.sampleRate,
            PI2 = Math.PI*2,
            abs = Math.abs,
            sign = v => v<0?-1:1,
            startSlide = slide *= 500 * PI2 / sampleRate / sampleRate,
            startFrequency = frequency *=
                (1 + randomness*2*Math.random() - randomness) * PI2 / sampleRate,
            modOffset = 0, // modulation offset
            repeat = 0,    // repeat offset
            crush = 0,     // bit crush offset
            jump = 1,      // pitch jump timer
            length,        // sample length
            b,             // sample buffer
            t = 0,         // sample time
            i = 0,         // sample index
            s = 0,         // sample value
            r = 1,         // noise seed
        f,             // wave frequency

        // biquad LP/HP filter
        quality = 2, w = PI2 * abs(filter) * 2 / sampleRate,
        cos = Math.cos(w), alpha = Math.sin(w) / 2 / quality,
        a0 = 1 + alpha, a1 = -2*cos / a0, a2 = (1 - alpha) / a0,
        b0 = (1 + sign(filter) * cos) / 2 / a0,
        b1 = -(sign(filter) + cos) / a0, b2 = b0,
        x2 = 0, x1 = 0, y2 = 0, y1 = 0;

        // scale by sample rate
        const minAttack = 9; // prevent pop if attack is 0
        attack = attack * sampleRate || minAttack;
        decay *= sampleRate;
        sustain *= sampleRate;
        release *= sampleRate;
        delay *= sampleRate;
        deltaSlide *= 500 * PI2 / sampleRate**3;
        modulation *= PI2 / sampleRate;
        pitchJump *= PI2 / sampleRate;
        pitchJumpTime *= sampleRate;
        repeatTime = repeatTime * sampleRate | 0;

        // allocate the full sample buffer up front, much faster than growing an array
        length = attack + decay + sustain + release + delay | 0;
        b = new Float32Array(length > 0 ? length : 0);

        // generate waveform
        for(; i < length; b[i++] = s * volume)                 // sample
        {
            if (!(++crush%(bitCrush*100|0)))                   // bit crush
            {
                s = shape? shape>1? shape>2? shape>3? shape>4? // wave shape
                    (t/PI2%1 < shapeCurve/2? 1 : -1) :         // 5 square duty
                    Math.sin(t**3) :                           // 4 noise
                    Math.max(Math.min(Math.tan(t),1),-1):      // 3 tan
                    1-(2*t/PI2%2+2)%2:                         // 2 saw
                    1-4*abs(Math.round(t/PI2)-t/PI2):          // 1 triangle
                    Math.sin(t);                               // 0 sin

                s = (repeatTime ?
                        1 - tremolo + tremolo*Math.sin(PI2*i/repeatTime) // tremolo
                        : 1) *
                    (shape>4?s:sign(s)*abs(s)**shapeCurve) * // shape curve
                    (i < attack ? i/attack :                 // attack
                    i < attack + decay ?                     // decay
                    1-((i-attack)/decay)*(1-sustainVolume) : // decay falloff
                    i < attack  + decay + sustain ?          // sustain
                    sustainVolume :                          // sustain volume
                    i < length - delay ?                     // release
                    (length - i - delay)/release *           // release falloff
                    sustainVolume :                          // release volume
                    0);                                      // post release

                s = delay ? s/2 + (delay > i ? 0 :           // delay
                    (i<length-delay? 1 : (length-i)/delay) * // release delay
                    b[i-delay|0]/2/volume) : s;              // sample delay

                if (filter)                                  // apply filter
                    s = y1 = b2*x2 + b1*(x2=x1) + b0*(x1=s) - a2*y2 - a1*(y2=y1);
            }

            f = (frequency += slide += deltaSlide) *// frequency
                Math.cos(modulation*modOffset++);   // modulation
            t += f + f*noise*((r=r*48271%2147483647)/2**30-1); // noise, MINSTD random

            if (jump && ++jump > pitchJumpTime)     // pitch jump
            {
                frequency += pitchJump;             // apply pitch jump
                startFrequency += pitchJump;        // also apply to start
                jump = 0;                           // stop pitch jump time
            }

            if (repeatTime && !(++repeat % repeatTime)) // repeat
            {
                frequency = startFrequency;   // reset frequency
                slide = startSlide;           // reset slide
                jump ||= 1;                   // reset pitch jump time
            }
        }

        return b; // return sample buffer
    },
  };


  // 以原生采样生成短瞬态。命中有低频鼓身、短促裂纹、金石尾音。轨道分离便于调音。
  const patches={
    body:{hz:164,slide:-1.94,delta:11.1,attack:.001,decay:.055,tail:.21,floor:.28,curve:.81},
    thud:{hz:95,slide:-.61,delta:1.1,attack:.003,decay:.052,tail:.32,floor:.52,curve:1.35,noise:.4},
    crack:{hz:1610,slide:-10,noise:2.1,wave:1,decay:.019,tail:.083,floor:.23,curve:1.7,filter:550},
    whoosh:{hz:436,slide:6.5,noise:3.4,wave:0,attack:.063,sustain:.004,tail:.07,filter:-2250},
    air:{hz:650,slide:-2.5,noise:3,wave:1,attack:.011,decay:.082,tail:.16,floor:.25,filter:-1500},
    bell:{hz:863,slide:-.009,mod:2.5,attack:.002,decay:.073,tail:.39,floor:.15,curve:2,delay:.085},
    steel:{hz:1385,slide:-.34,mod:8.4,wave:1,attack:.001,decay:.026,tail:.25,floor:.29,delay:.025,curve:1.8},
    chime:{hz:586,slide:.035,attack:.012,decay:.08,tail:.58,floor:.38,delay:.105,curve:1.6},
    tear:{hz:1290,slide:-4.17,attack:.009,wave:1,noise:1.5,tail:.18,filter:940},
    bass:{hz:214,slide:-1.24,attack:.053,noise:.65,tail:.29,wave:0,filter:-430},
    splinter:{hz:2030,slide:-4.6,attack:.002,noise:1.25,wave:2,tail:.17,filter:1200}
  };
  const cache=new Map();
  function samples(id){
    if(cache.has(id))return cache.get(id);
    const p=patches[id];
    const data=bank.buildSamples(1,0,p.hz,p.attack,p.sustain,p.tail,p.wave,p.curve,p.slide,p.delta,
      0,0,0,p.noise,p.mod,0,p.delay,p.floor,p.decay,0,p.filter);
    let peak=.001;
    for(let i=0;i<data.length;i++)peak=Math.max(peak,Math.abs(data[i]));
    for(let i=0;i<data.length;i++)data[i]/=peak;
    cache.set(id,data);
    return data;
  }
  const channels=new WeakMap();
  T.soundBank={names:Object.keys(patches),samples};
  T.voices=(ctx)=>{
    if(!ctx)return ()=>{};
    if(channels.has(ctx))return channels.get(ctx);
    const buffers=new Map(),bus=ctx.createGain();
    bus.gain.value=.76;
    const limiter=ctx.createDynamicsCompressor();
    limiter.threshold.value=-9;limiter.knee.value=6;limiter.ratio.value=5;
    limiter.attack.value=.002;limiter.release.value=.13;
    bus.connect(limiter);limiter.connect(ctx.destination);
    const play=(name,volume,pitch=1,delay=0,pan=0)=>{
      if(!buffers.has(name)){
        const data=samples(name),buffer=ctx.createBuffer(1,data.length,bank.sampleRate);
        buffer.getChannelData(0).set(data);
        buffers.set(name,buffer);
      }
      const voice=ctx.createBufferSource(),mix=ctx.createGain();
      voice.buffer=buffers.get(name);voice.playbackRate.value=pitch;
      mix.gain.value=volume;
      voice.connect(mix);
      const side=ctx.createStereoPanner?.();
      if(side){side.pan.value=pan;mix.connect(side);side.connect(bus);}
      else mix.connect(bus);
      voice.onended=()=>{voice.disconnect();mix.disconnect();side?.disconnect();};
      voice.start(ctx.currentTime+delay);
    };
    const cue=(name,weight=1,dir=1,world=-1)=>{
      if(ctx.state==='closed')return;
      const pan=dir*.19, note=[1,1.125,.75,.67,.89,.6,.5,.84][world]||1;
      switch(name){
        case 'draw':
          play('tear',.080,1.51,0,-.18);play('bell',.089,1.44,.014);
          break;
        case 'wind':
          play('whoosh',.21,1.15,0,-pan);break;
        case 'cast':
          play('air',.14,1.3,0,-pan);play('chime',.13,1.26,0,-pan);break;
        case 'warn':
          play('bass',.26,note,0,.22);play('air',.15,.75,0,.18);
          play(['steel','bell','whoosh','body','tear','crack','thud','tear'][world]||'whoosh',.13,note,.055,.23);break;
        case 'hit':{
          const q=.97-(weight-.7)*.2;
          play('body',.46*weight,q,0,pan);
          play('crack',.285*weight,q,0,pan);
          play('air',.092*weight,.97,.012,pan);
          play(dir>0?'steel':'thud',.17*weight,dir>0?1.12:.77,.008,pan);
          if(weight>.85){
            play('thud',.38*weight,.83,.016,pan);
            play('splinter',.12,.91,.026,pan);
            play('splinter',.09,1.2,.071,-pan);
          }
          break;
        }
        case 'guard':
          play('steel',.22,.87,0,-.18);play('bell',.17,1.33,.028,-.2);play('body',.11,1.36);break;
        case 'block':
          play('body',.24,1.45,0,pan);play('steel',.27,1.04,.006,pan);
          play('crack',.115,1.37,0,pan);play('bell',.12,.84,.028,pan);break;
        case 'evade': play('whoosh',.17,1.55,0,pan);break;
        case 'break':
          play('thud',.32,.65);play('splinter',.2,1.3);play('steel',.19,1.6,.042);play('chime',.16,1.5,.085);break;
        case 'ally':
          play('chime',.14,1);play('chime',.14,1.5,.072);play('bell',.11,2,.123);break;
      }
    };
    channels.set(ctx,cue);
    return cue;
  };
})(Tide);

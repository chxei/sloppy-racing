// A continuous firing-order source, intake and exhaust harmonics, filtered air
// and tire noise. All voices are created on the first user gesture.
export function sound() {
  let ac,
    master,
    filter,
    voices,
    noise,
    air,
    tyre,
    impact,
    siren,
    compressor,
    until = 0,
    start = 0,
    previous = 0,
    lastHit = -1
  function unlock() {
    if (ac) {
      if (ac.state === 'suspended') ac.resume()
      return
    }
    ac = new AudioContext()
    master = ac.createGain()
    master.gain.value = 0
    compressor = ac.createDynamicsCompressor()
    master.connect(compressor).connect(ac.destination)
    filter = ac.createBiquadFilter()
    filter.connect(master)
    function voice(type, output = master) {
      const src = ac.createOscillator(),
        g = ac.createGain()
      g.gain.value = 0
      src.type = type
      src.connect(g).connect(output)
      src.start()
      return (hz, volume) => {
        src.frequency.setTargetAtTime(hz, ac.currentTime, 0.022)
        g.gain.setTargetAtTime(volume, ac.currentTime, 0.024)
      }
    }
    voices = ['triangle', 'sawtooth', 'triangle', 'sawtooth', 'sine', 'sine'].map((type) =>
      voice(type, filter),
    )
    siren = voice('sine')
    const buf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate)
    const samples = buf.getChannelData(0)
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1
    const wind = ac.createBufferSource()
    wind.buffer = buf
    wind.loop = true
    wind.start()
    function hiss(q) {
      const f = ac.createBiquadFilter(),
        g = ac.createGain()
      f.type = 'bandpass'
      f.Q.value = q
      g.gain.value = 0
      wind.connect(f).connect(g).connect(master)
      return (frequency, volume) => {
        f.frequency.setTargetAtTime(frequency, ac.currentTime, 0.03)
        g.gain.setTargetAtTime(volume, ac.currentTime, 0.04)
      }
    }
    noise = hiss(0.6)
    air = hiss(2)
    tyre = hiss(12)
    impact = hiss(0.7)
  }
  function preview() {
    unlock()
    start = ac.currentTime
    until = start + 3.5
  }
  function stop() {
    until = 0
    if (ac) master.gain.setTargetAtTime(0, ac.currentTime, 0.04)
  }
  function update(c, r, volume) {
    if (!ac) return
    const t = ac.currentTime,
      a = r?.player
    if (!volume || (!r && t > until)) {
      master.gain.setTargetAtTime(0, t, 0.028)
      return
    }
    master.gain.setTargetAtTime(volume * 0.7, t, 0.03)
    const sweep = Math.max(0, Math.sin((t - start) * 1.07 - 0.25))
    const rpm = a ? a.rpm : c.idle + (c.limit - c.idle) * sweep ** 1.6
    const gas = a ? a.pedal : t - start < 1.72 ? sweep : 0
    const f = (rpm * c.cylinders) / 120,
      load = gas * 0.64 + 0.36
    const cut = a?.limiter ? 0.34 : a?.shiftTime ? 0.42 : 1
    const low = 1 - rpm / c.limit,
      high = 1 - low,
      tone = c.tone
    filter.frequency.setTargetAtTime(540 + high * (1000 + tone * 3600) + gas * 900, t, 0.03)
    const gain = cut * load
    voices[0](f * 0.5, (0.29 - 0.13 * tone + low * 0.12) * gain)
    voices[1](f, (0.2 + 0.13 * low) * gain)
    voices[2](f * 2.004, (0.1 + tone * 0.19) * gain)
    voices[3](f * (3 + tone * 0.014), (0.034 + high * 0.14) * gain)
    voices[4](f * (c.layout === 'F6' ? 1.5 : 1.005), (0.15 + tone * 0.09) * gain)
    const boost = a ? a.boost : sweep
    voices[5](
      rpm * (c.induction === 'SC' ? 0.34 : 0.52),
      c.lag ? boost * (c.induction === 'SC' ? 0.102 : 0.045) : 0,
    )
    const release = c.lag && previous - boost > 0.017 ? 0.36 : 0
    air(3200, boost * (c.lag ? 0.11 : 0) + release + (a?.spray ? 0.54 : 0))
    previous = boost
    noise(200 + f * 0.7, 0.17 * gain + (a?.v || 0) * 0.0022 + (1 - gas) * high * 0.22)
    tyre(1480 + 78 * Math.sin(t * 32), a ? a.drift * 0.73 + a.spin * 0.14 : 0)
    if (a?.hit > 0.21 && t - lastHit > 0.24) lastHit = t
    impact(118, Math.max(0, 0.24 - (t - lastHit)) * 6)
    siren(820 + 268 * Math.sin(t * 6), r?.pursuit * 0.032 || 0)
  }
  return { unlock, preview, stop, update }
}

import { useEffect, useRef, useState } from 'react'
import { fadeVolume, nextPlanetTrack, planetMusicFadeMs, planetMusicVolume, planetPlaylist } from './planet-playlist'
import { MusicDeckLine } from './HudContour'
import styles from './PlanetMusic.module.css'

export function PlanetMusic() {
  const toggleRef = useRef<() => void>(() => {})
  const nextRef = useRef<() => void>(() => {})
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const volumeRef = useRef(planetMusicVolume)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [playing, setPlaying] = useState(false)
  const [unavailable, setUnavailable] = useState(false)
  const [volume, setVolume] = useState(planetMusicVolume)
  const [track, setTrack] = useState(trackLabel(planetPlaylist[0]))

  useEffect(() => {
    const audio = new Audio()
    audio.preload = 'none'
    audio.volume = 0
    audioRef.current = audio
    let frame = 0
    let drawFrame = 0
    let index = 0
    let playingNow = false
    let failures = 0
    let fadingOut = false
    let context: AudioContext | null = null
    let analyser: AnalyserNode | null = null
    const bins = new Uint8Array(32)

    const fadeTo = (target: number, after?: () => void) => {
      const from = audio.volume
      const start = performance.now()
      window.cancelAnimationFrame(frame)
      const step = (now: number) => {
        const progress = (now - start) / planetMusicFadeMs
        audio.volume = fadeVolume(from, target, progress)
        if (progress < 1) {
          frame = window.requestAnimationFrame(step)
          return
        }
        audio.volume = target
        after?.()
      }
      frame = window.requestAnimationFrame(step)
    }

    const paint = (levels: Uint8Array | null) => {
      const canvas = canvasRef.current
      const surface = canvas?.getContext('2d')
      if (!canvas || !surface) {
        return
      }
      surface.clearRect(0, 0, canvas.width, canvas.height)
      surface.fillStyle = '#42c8f5'
      const count = levels?.length ?? 24
      const gap = canvas.width / count
      for (let bar = 0; bar < count; bar += 1) {
        const level = levels ? levels[bar] / 255 : 0
        const height = Math.max(1, level * canvas.height)
        surface.globalAlpha = levels ? 0.35 + level * 0.65 : 0.25
        surface.fillRect(bar * gap, canvas.height - height, Math.max(1, gap - 1), height)
      }
      surface.globalAlpha = 1
    }

    const draw = () => {
      if (!playingNow || !analyser) {
        paint(null)
        return
      }
      analyser.getByteFrequencyData(bins)
      paint(bins)
      drawFrame = window.requestAnimationFrame(draw)
    }

    const ensureAnalyser = () => {
      if (context) {
        void context.resume()
        return
      }
      const AudioContextImpl = window.AudioContext
      context = new AudioContextImpl()
      const source = context.createMediaElementSource(audio)
      analyser = context.createAnalyser()
      analyser.fftSize = 64
      source.connect(analyser)
      analyser.connect(context.destination)
    }

    const playCurrent = (fromStart: boolean) => {
      const src = planetPlaylist[index]
      if (!src) {
        return
      }
      setTrack(trackLabel(src))
      const absolute = new URL(src, window.location.href).href
      if (audio.src !== absolute) {
        audio.src = src
        if (fromStart) {
          audio.currentTime = 0
        }
      }
      fadingOut = false
      void audio.play().then(() => {
        failures = 0
        if (playingNow) {
          ensureAnalyser()
          fadeTo(volumeRef.current)
          window.cancelAnimationFrame(drawFrame)
          draw()
        }
      }).catch(() => {
        if (!playingNow) {
          return
        }
        failures += 1
        playingNow = false
        setPlaying(false)
        setUnavailable(true)
      })
    }

    const onEnded = () => {
      if (!playingNow || planetPlaylist.length === 0) {
        return
      }
      index = nextPlanetTrack(index, planetPlaylist.length)
      playCurrent(true)
    }

    const onError = () => {
      if (!playingNow || planetPlaylist.length === 0) {
        return
      }
      failures += 1
      if (failures >= planetPlaylist.length) {
        playingNow = false
        setPlaying(false)
        setUnavailable(true)
        return
      }
      index = nextPlanetTrack(index, planetPlaylist.length)
      playCurrent(true)
    }

    const onTime = () => {
      if (!playingNow || fadingOut || !Number.isFinite(audio.duration)) {
        return
      }
      const remaining = audio.duration - audio.currentTime
      if (remaining > 0 && remaining < planetMusicFadeMs / 1000) {
        fadingOut = true
        fadeTo(0)
      }
    }

    audio.addEventListener('ended', onEnded)
    audio.addEventListener('error', onError)
    audio.addEventListener('timeupdate', onTime)
    paint(null)

    toggleRef.current = () => {
      if (planetPlaylist.length === 0) {
        return
      }
      if (playingNow) {
        playingNow = false
        setPlaying(false)
        window.cancelAnimationFrame(drawFrame)
        paint(null)
        fadeTo(0, () => {
          if (!playingNow) {
            audio.pause()
          }
        })
        return
      }
      playingNow = true
      setPlaying(true)
      setUnavailable(false)
      ensureAnalyser()
      playCurrent(false)
    }

    nextRef.current = () => {
      if (planetPlaylist.length === 0) {
        return
      }
      index = nextPlanetTrack(index, planetPlaylist.length)
      setTrack(trackLabel(planetPlaylist[index]))
      if (!playingNow) {
        return
      }
      playCurrent(true)
    }

    return () => {
      window.cancelAnimationFrame(frame)
      window.cancelAnimationFrame(drawFrame)
      playingNow = false
      toggleRef.current = () => {}
      nextRef.current = () => {}
      audio.pause()
      audio.removeEventListener('ended', onEnded)
      audio.removeEventListener('error', onError)
      audio.removeEventListener('timeupdate', onTime)
      audio.src = ''
      audio.load()
      audioRef.current = null
      void context?.close()
    }
  }, [])

  if (planetPlaylist.length === 0) {
    return null
  }

  return (
    <section className={styles.deck} data-playing={playing ? 'true' : 'false'} aria-label="Audio system">
      <MusicDeckLine />
      <p className={styles.track}>{track}</p>
      <p className={styles.state}>{playing ? 'Audio system active' : 'Audio standby'}</p>
      <canvas ref={canvasRef} className={styles.levels} width={96} height={22} aria-hidden="true" />
      <div className={styles.transport}>
        <button
          type="button"
          aria-pressed={playing}
          aria-label={playing ? 'Pause background music' : 'Play background music'}
          disabled={unavailable}
          onClick={() => toggleRef.current()}
        >
          {playing ? <PauseIcon /> : <PlayIcon />}
        </button>
        <button type="button" aria-label="Next track" disabled={unavailable} onClick={() => nextRef.current()}>
          <NextIcon />
        </button>
        <label className={styles.volume}>
          Volume
          <input
            type="range"
            min={0}
            max={1}
            step={0.01}
            value={volume}
            onChange={(event) => {
              const next = Number(event.target.value)
              volumeRef.current = next
              setVolume(next)
              const audio = audioRef.current
              if (audio && playing) {
                audio.volume = next
              }
            }}
          />
        </label>
      </div>
    </section>
  )
}

function trackLabel(src: string | undefined): string {
  if (!src) {
    return 'No track'
  }
  const file = src.split('/').pop() ?? src
  return file.replace(/\.[a-z0-9]+$/i, '')
}

function PlayIcon() {
  return (
    <svg viewBox="0 0 12 12" aria-hidden="true">
      <path d="M3.2 1.8v8.4L10 6 3.2 1.8z" />
    </svg>
  )
}

function PauseIcon() {
  return (
    <svg viewBox="0 0 12 12" aria-hidden="true">
      <path d="M2.4 1.8h2.4v8.4H2.4zm4.8 0h2.4v8.4H7.2z" />
    </svg>
  )
}

function NextIcon() {
  return (
    <svg viewBox="0 0 12 12" aria-hidden="true">
      <path d="M1.6 2.2v7.6L7.2 6 1.6 2.2zM8.2 2.2h2.2v7.6H8.2z" />
    </svg>
  )
}

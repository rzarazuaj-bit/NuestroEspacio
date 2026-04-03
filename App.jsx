import { useState, useEffect, useCallback } from 'react'
import { sset, lget, lset, ldel, listen } from './storage.js'
import { askClaude, getApiKey, saveApiKey } from './api.js'

// ─────────────────────────────────────────────────────────────────────────────
// PALETA
// ─────────────────────────────────────────────────────────────────────────────
const P = {
  lavender : '#D4B8E8',
  lilac    : '#ECD5F5',
  blush    : '#F5D4E8',
  sky      : '#B8D4F5',
  purple   : '#9B7EC8',
  pink     : '#D87CB8',
  blue     : '#7EB8E8',
  text     : '#4A3060',
  muted    : '#9A88A8',
  card     : 'rgba(255,255,255,0.82)',
  bg1      : '#F3EAFF',
  bg2      : '#FDE8F4',
  bg3      : '#E8EDFF',
}

// ─────────────────────────────────────────────────────────────────────────────
// CONSTANTES
// ─────────────────────────────────────────────────────────────────────────────
const ABOUT_PROMPTS = [
  { e: '🎬', q: '¿Cuál es tu película o serie favorita?' },
  { e: '🍕', q: '¿Tu comida favorita?' },
  { e: '✨', q: '¿Qué te hace especial o única/único?' },
  { e: '🌙', q: '¿Cómo es tu noche perfecta?' },
  { e: '🎵', q: '¿Qué canción te describe ahora mismo?' },
  { e: '💭', q: '¿Cuál es tu sueño más grande?' },
  { e: '😂', q: '¿Qué te hace reír siempre?' },
  { e: '🌈', q: '¿Cuál es tu color favorito y qué significa para ti?' },
  { e: '🐾', q: '¿Tienes mascotas o cuál animal te encantaría tener?' },
  { e: '💫', q: '¿Qué quisieras que yo supiera de ti?' },
]

const CATS = [
  { id: 'actividad', label: '🎮 Actividad',      color: 'rgba(184,212,245,0.5)' },
  { id: 'pelicula',  label: '🎬 Película/Anime',  color: 'rgba(212,184,232,0.5)' },
  { id: 'juego',     label: '🎯 Juego online',    color: 'rgba(245,212,232,0.5)' },
  { id: 'otro',      label: '💫 Otro',            color: 'rgba(236,213,245,0.5)' },
]

// ─────────────────────────────────────────────────────────────────────────────
// COMPONENTES BASE
// ─────────────────────────────────────────────────────────────────────────────
function Bubbles() {
  const bs = [
    { s: 90,  x: '5%',  y: '3%',  c: P.lavender, d: 0   },
    { s: 55,  x: '78%', y: '8%',  c: P.blush,    d: 1.2 },
    { s: 130, x: '55%', y: '65%', c: P.sky,      d: 2   },
    { s: 45,  x: '15%', y: '75%', c: P.lilac,    d: 0.6 },
    { s: 70,  x: '88%', y: '45%', c: P.blush,    d: 1.8 },
    { s: 40,  x: '40%', y: '20%', c: P.lavender, d: 0.9 },
  ]
  return (
    <div style={{ position: 'fixed', inset: 0, pointerEvents: 'none', zIndex: 0, overflow: 'hidden' }}>
      {bs.map((b, i) => (
        <div key={i} style={{
          position: 'absolute', width: b.s, height: b.s, left: b.x, top: b.y,
          background: b.c, borderRadius: '50%', opacity: 0.28,
          filter: 'blur(22px)',
          animation: `floatY ${4 + i * 0.7}s ease-in-out infinite`,
          animationDelay: `${b.d}s`,
        }} />
      ))}
    </div>
  )
}

function Card({ children, style = {}, onClick }) {
  const [hov, setHov] = useState(false)
  return (
    <div
      onClick={onClick}
      onMouseEnter={() => onClick && setHov(true)}
      onMouseLeave={() => setHov(false)}
      style={{
        background: P.card,
        backdropFilter: 'blur(18px)',
        WebkitBackdropFilter: 'blur(18px)',
        borderRadius: 22,
        border: '1px solid rgba(255,255,255,0.88)',
        boxShadow: hov
          ? '0 8px 32px rgba(155,126,200,0.28)'
          : '0 3px 20px rgba(155,126,200,0.14)',
        padding: '18px 20px',
        cursor: onClick ? 'pointer' : 'default',
        transform: hov ? 'translateY(-2px)' : 'none',
        transition: 'all 0.22s ease',
        ...style,
      }}
    >{children}</div>
  )
}

function Btn({ children, onClick, style = {}, variant = 'primary', disabled = false, loading = false }) {
  const [hov, setHov] = useState(false)
  const base = {
    border: 'none', borderRadius: 50, padding: '13px 26px',
    fontSize: 14, fontFamily: "'Quicksand', sans-serif", fontWeight: 700,
    cursor: disabled || loading ? 'not-allowed' : 'pointer',
    opacity: disabled || loading ? 0.62 : 1,
    transition: 'all 0.2s',
    display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
    transform: hov && !disabled && !loading ? 'scale(1.03)' : 'scale(1)',
  }
  const v = {
    primary: {
      background: `linear-gradient(135deg, ${P.purple}, ${P.pink})`,
      color: '#fff',
      boxShadow: '0 4px 16px rgba(155,126,200,0.38)',
    },
    secondary: {
      background: 'rgba(255,255,255,0.85)',
      color: P.purple,
      border: `1.5px solid ${P.lavender}`,
    },
    ghost: { background: 'transparent', color: P.muted },
  }
  return (
    <button
      onClick={!disabled && !loading ? onClick : undefined}
      onMouseEnter={() => setHov(true)}
      onMouseLeave={() => setHov(false)}
      style={{ ...base, ...v[variant], ...style }}
    >
      {loading && (
        <span style={{ animation: 'spin 1s linear infinite', display: 'inline-block', lineHeight: 1 }}>✦</span>
      )}
      {children}
    </button>
  )
}

function Inp({ value, onChange, placeholder, multiline = false, rows = 3, style = {}, onKeyDown }) {
  const [foc, setFoc] = useState(false)
  const base = {
    width: '100%', padding: '13px 16px', borderRadius: 16,
    border: `1.5px solid ${foc ? P.purple : P.lavender}`,
    background: 'rgba(255,255,255,0.92)', color: P.text,
    fontSize: 14, fontFamily: "'Quicksand', sans-serif",
    outline: 'none', transition: 'border 0.2s, box-shadow 0.2s',
    boxShadow: foc ? `0 0 0 3px rgba(155,126,200,0.15)` : 'none',
    resize: 'none',
    ...style,
  }
  if (multiline)
    return (
      <textarea
        value={value}
        onChange={e => onChange(e.target.value)}
        placeholder={placeholder}
        rows={rows}
        onFocus={() => setFoc(true)}
        onBlur={() => setFoc(false)}
        onKeyDown={onKeyDown}
        style={{ ...base, lineHeight: 1.55 }}
      />
    )
  return (
    <input
      value={value}
      onChange={e => onChange(e.target.value)}
      placeholder={placeholder}
      onFocus={() => setFoc(true)}
      onBlur={() => setFoc(false)}
      onKeyDown={onKeyDown}
      style={base}
    />
  )
}

function BackBtn({ onBack }) {
  return (
    <button onClick={onBack} style={{
      background: 'rgba(255,255,255,0.75)',
      border: '1px solid rgba(212,184,232,0.6)',
      borderRadius: 50, padding: '9px 18px',
      cursor: 'pointer',
      fontFamily: "'Quicksand', sans-serif",
      fontSize: 13, fontWeight: 600, color: P.muted,
      display: 'flex', alignItems: 'center', gap: 4,
      boxShadow: '0 2px 8px rgba(155,126,200,0.15)',
      transition: 'all 0.18s',
    }}>← Volver</button>
  )
}

function Modal({ children, onClose }) {
  // Cierra al hacer clic fuera
  return (
    <div
      onClick={e => e.target === e.currentTarget && onClose()}
      style={{
        position: 'fixed', inset: 0, zIndex: 200,
        background: 'rgba(74,48,96,0.38)',
        backdropFilter: 'blur(10px)',
        WebkitBackdropFilter: 'blur(10px)',
        display: 'flex', alignItems: 'flex-end', justifyContent: 'center',
        padding: '0 12px 20px',
      }}
    >
      <div style={{ width: '100%', maxWidth: 440, animation: 'fadeUp 0.28s ease-out' }}>
        {children}
      </div>
    </div>
  )
}

// Texto de encabezado tipo título romántico
function Title({ children, size = 30, style = {} }) {
  return (
    <h2 style={{
      fontFamily: "'Dancing Script', cursive",
      fontSize: size, color: P.purple,
      margin: 0, lineHeight: 1.15, ...style,
    }}>{children}</h2>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// PANTALLA: CONFIGURAR API KEY
// ─────────────────────────────────────────────────────────────────────────────
function ApiKeyScreen({ onDone }) {
  const [key, setKey] = useState('')
  const [err, setErr] = useState('')

  function save() {
    if (key.trim().length < 20) { setErr('La clave parece muy corta. Revísala.'); return }
    saveApiKey(key.trim())
    onDone()
  }

  return (
    <div style={{
      minHeight: '100vh', display: 'flex', flexDirection: 'column',
      alignItems: 'center', justifyContent: 'center',
      padding: '24px 20px', position: 'relative', zIndex: 1,
    }}>
      <div style={{ width: '100%', maxWidth: 380, animation: 'fadeUp 0.6s ease-out' }}>
        <div style={{ textAlign: 'center', marginBottom: 28 }}>
          <div style={{ fontSize: 54, marginBottom: 10 }}>🔑</div>
          <Title size={32}>Configuración inicial</Title>
          <p style={{ color: P.muted, fontSize: 14, marginTop: 10, lineHeight: 1.6 }}>
            Para usar las funciones de IA necesitas tu clave de la API de Anthropic.
            Solo se guarda en este dispositivo.
          </p>
        </div>

        <Card>
          <p style={{ color: P.text, fontWeight: 700, fontSize: 14, marginBottom: 6 }}>
            API Key de Anthropic
          </p>
          <p style={{ color: P.muted, fontSize: 12, marginBottom: 14, lineHeight: 1.5 }}>
            Obtenla en{' '}
            <a href="https://console.anthropic.com/settings/keys" target="_blank" rel="noreferrer"
              style={{ color: P.purple }}>console.anthropic.com</a>
          </p>
          <Inp
            value={key}
            onChange={v => { setKey(v); setErr('') }}
            placeholder="sk-ant-api03-..."
            onKeyDown={e => e.key === 'Enter' && save()}
            style={{ marginBottom: err ? 6 : 14 }}
          />
          {err && <p style={{ color: '#D85A8A', fontSize: 12, marginBottom: 12 }}>{err}</p>}
          <Btn onClick={save} disabled={key.trim().length < 10} style={{ width: '100%' }}>
            Guardar y continuar 💜
          </Btn>
          <p style={{ color: P.muted, fontSize: 11, marginTop: 12, textAlign: 'center', lineHeight: 1.5 }}>
            Si no tienes API key, puedes igualmente usar la app —
            las funciones de IA simplemente no estarán disponibles.
          </p>
          <Btn onClick={onDone} variant="ghost" style={{ width: '100%', marginTop: 4, fontSize: 12 }}>
            Continuar sin API key
          </Btn>
        </Card>
      </div>
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// PANTALLA: LOGIN / REGISTRO
// ─────────────────────────────────────────────────────────────────────────────
function LoginScreen({ onLogin, registered }) {
  const [name, setName] = useState('')
  const [mode, setMode] = useState('choose')

  function doLogin() {
    const trimmed = name.trim()
    if (trimmed.length >= 2) onLogin(trimmed)
  }

  return (
    <div style={{
      minHeight: '100vh', display: 'flex', flexDirection: 'column',
      alignItems: 'center', justifyContent: 'center',
      padding: '24px 20px', position: 'relative', zIndex: 1,
    }}>
      <div style={{ width: '100%', maxWidth: 380, animation: 'fadeUp 0.7s ease-out' }}>

        {/* Hero */}
        <div style={{ textAlign: 'center', marginBottom: 32 }}>
          <div style={{ fontSize: 62, animation: 'pulse 3s ease-in-out infinite', marginBottom: 10 }}>💌</div>
          <Title size={42}>Nuestro Espacio</Title>
          <p style={{ color: P.muted, fontSize: 14, marginTop: 10 }}>
            Un rinconcito solo para nosotros ✨
          </p>
        </div>

        <Card>
          {mode === 'choose' && (
            <div style={{ animation: 'fadeUp 0.3s ease-out' }}>
              <p style={{ color: P.text, fontWeight: 700, fontSize: 15, marginBottom: 18, textAlign: 'center' }}>
                ¿Cómo quieres entrar?
              </p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <Btn onClick={() => setMode('new')} style={{ width: '100%' }}>
                  ✨ Soy nueva/nuevo aquí
                </Btn>
                {registered.length > 0 && (
                  <Btn onClick={() => setMode('existing')} variant="secondary" style={{ width: '100%' }}>
                    💜 Ya tengo mi nombre registrado
                  </Btn>
                )}
              </div>
            </div>
          )}

          {mode === 'new' && (
            <div style={{ animation: 'fadeUp 0.3s ease-out' }}>
              <p style={{ color: P.text, fontWeight: 700, fontSize: 15, marginBottom: 14 }}>
                ¿Cómo quieres que te llame? 🌸
              </p>
              <Inp
                value={name}
                onChange={setName}
                placeholder="Tu nombre o apodito..."
                onKeyDown={e => e.key === 'Enter' && doLogin()}
                style={{ marginBottom: 14 }}
              />
              <div style={{ display: 'flex', gap: 8 }}>
                <Btn onClick={() => { setMode('choose'); setName('') }} variant="secondary" style={{ flex: 1 }}>
                  Atrás
                </Btn>
                <Btn onClick={doLogin} disabled={name.trim().length < 2} style={{ flex: 2 }}>
                  Entrar 💫
                </Btn>
              </div>
            </div>
          )}

          {mode === 'existing' && (
            <div style={{ animation: 'fadeUp 0.3s ease-out' }}>
              <p style={{ color: P.text, fontWeight: 700, fontSize: 15, marginBottom: 14 }}>
                Elige tu nombre 💜
              </p>
              {registered.length > 0 && (
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 12 }}>
                  {registered.map(u => (
                    <button key={u} onClick={() => setName(u)} style={{
                      background: name === u ? P.lavender : 'rgba(255,255,255,0.85)',
                      border: `1.5px solid ${P.lavender}`,
                      borderRadius: 50, padding: '8px 18px',
                      fontSize: 14, fontFamily: "'Quicksand', sans-serif",
                      cursor: 'pointer', color: P.purple, fontWeight: 700,
                      transition: 'all 0.18s',
                    }}>{u}</button>
                  ))}
                </div>
              )}
              <Inp
                value={name}
                onChange={setName}
                placeholder="O escribe tu nombre..."
                onKeyDown={e => e.key === 'Enter' && doLogin()}
                style={{ marginBottom: 14 }}
              />
              <div style={{ display: 'flex', gap: 8 }}>
                <Btn onClick={() => { setMode('choose'); setName('') }} variant="secondary" style={{ flex: 1 }}>
                  Atrás
                </Btn>
                <Btn onClick={doLogin} disabled={name.trim().length < 2} style={{ flex: 2 }}>
                  Entrar 💫
                </Btn>
              </div>
            </div>
          )}
        </Card>

        <p style={{
          textAlign: 'center',
          fontFamily: "'Dancing Script', cursive",
          fontSize: 17, color: P.lavender, marginTop: 26,
        }}>Hecho con mucho amor 💜</p>
      </div>
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// PANTALLA: HOME
// ─────────────────────────────────────────────────────────────────────────────
function HomeScreen({ user, partner, onNav, onLogout, onSettings }) {
  const sections = [
    {
      id: 'about',
      e: '🌸',
      title: 'Quiero conocerte más',
      desc: 'Cuéntame todo sobre ti',
      grad: `linear-gradient(135deg, rgba(212,184,232,0.55), rgba(245,212,232,0.55))`,
    },
    {
      id: 'songs',
      e: '🎵',
      title: 'Dime una canción...',
      desc: 'Y yo te doy otra a cambio',
      grad: `linear-gradient(135deg, rgba(184,212,245,0.55), rgba(212,184,232,0.55))`,
    },
    {
      id: 'ideas',
      e: '💡',
      title: 'Ideas',
      desc: 'Cosas lindas que podemos hacer',
      grad: `linear-gradient(135deg, rgba(245,212,232,0.55), rgba(236,213,245,0.55))`,
    },
  ]

  return (
    <div style={{ minHeight: '100vh', padding: '28px 18px 48px', position: 'relative', zIndex: 1 }}>
      <div style={{ maxWidth: 420, margin: '0 auto' }}>

        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 26 }}>
          <div>
            <p style={{ color: P.muted, fontSize: 13, marginBottom: 2 }}>Hola,</p>
            <Title size={32}>{user} 💜</Title>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button onClick={onSettings} style={{
              background: 'rgba(255,255,255,0.72)',
              border: '1px solid rgba(212,184,232,0.5)',
              borderRadius: 50, padding: '8px 14px',
              cursor: 'pointer', fontSize: 16,
            }}>⚙️</button>
            <button onClick={onLogout} style={{
              background: 'rgba(255,255,255,0.72)',
              border: '1px solid rgba(212,184,232,0.5)',
              borderRadius: 50, padding: '8px 14px',
              cursor: 'pointer',
              fontFamily: "'Quicksand', sans-serif",
              fontSize: 12, color: P.muted,
            }}>Salir</button>
          </div>
        </div>

        {/* Partner banner */}
        {partner ? (
          <Card style={{
            marginBottom: 22,
            background: `linear-gradient(135deg, rgba(212,184,232,0.45), rgba(245,212,232,0.45))`,
            textAlign: 'center', padding: '13px 20px',
          }}>
            <p style={{ color: P.purple, fontSize: 14, fontWeight: 700 }}>
              💌 <strong>{partner}</strong> también está en este espacio
            </p>
          </Card>
        ) : (
          <Card style={{ marginBottom: 22, textAlign: 'center', padding: '14px 20px' }}>
            <p style={{ color: P.muted, fontSize: 13, lineHeight: 1.55 }}>
              💫 Cuando ella abra la app y se registre,<br />
              la verás aquí aparecer
            </p>
          </Card>
        )}

        {/* Nav cards */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {sections.map((s, i) => (
            <Card
              key={s.id}
              onClick={() => onNav(s.id)}
              style={{
                background: s.grad,
                border: '1px solid rgba(255,255,255,0.85)',
                padding: '22px 20px',
                animation: `fadeUp 0.5s ease-out ${i * 0.12 + 0.1}s both`,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                <span style={{ fontSize: 38 }}>{s.e}</span>
                <div style={{ flex: 1 }}>
                  <p style={{ fontWeight: 700, fontSize: 16, color: P.text, marginBottom: 4 }}>{s.title}</p>
                  <p style={{ fontSize: 13, color: P.muted }}>{s.desc}</p>
                </div>
                <span style={{ fontSize: 22, color: P.lavender }}>›</span>
              </div>
            </Card>
          ))}
        </div>

        <p style={{
          textAlign: 'center',
          fontFamily: "'Dancing Script', cursive",
          fontSize: 20, color: P.lavender, marginTop: 36,
        }}>
          "El amor empieza con una sonrisa" 🌸
        </p>
      </div>
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// PANTALLA: CONÓCEME MÁS
// ─────────────────────────────────────────────────────────────────────────────
function AboutScreen({ user, partner, onBack }) {
  const [mine, setMine]     = useState({})
  const [theirs, setTheirs] = useState({})
  const [view, setView]     = useState('me')
  const [active, setActive] = useState(null)   // índice del prompt activo
  const [val, setVal]       = useState('')

  const load = useCallback(() => {
    const m = sget(`about:${user}`) || {}
    setMine(m)
    if (partner) {
      const t = sget(`about:${partner}`) || {}
      setTheirs(t)
    }
  }, [user, partner])

  useEffect(() => {
  const unsubMine = listen(`about:${user}`, data => {
    setMine(data || {})
  })

  let unsubTheirs = null
  if (partner) {
    unsubTheirs = listen(`about:${partner}`, data => {
      setTheirs(data || {})
    })
  }

  return () => {
    unsubMine && unsubMine()
    unsubTheirs && unsubTheirs()
  }
}, [user, partner])

  const answers = view === 'me' ? mine : theirs

  function openEdit(i) {
    setActive(i)
    setVal(mine[i] || '')
  }

  function save() {
    if (!val.trim() || active === null) return
    const upd = { ...mine, [active]: val.trim() }
    sset(`about:${user}`, upd)
    setMine(upd)
    setActive(null)
    setVal('')
  }

  return (
    <div style={{ minHeight: '100vh', padding: '24px 18px 48px', position: 'relative', zIndex: 1 }}>
      <div style={{ maxWidth: 420, margin: '0 auto' }}>

        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 22 }}>
          <BackBtn onBack={onBack} />
          <Title size={26}>Conociéndonos 🌸</Title>
        </div>

        {/* Tab yo / ella */}
        {partner && (
          <div style={{
            display: 'flex', gap: 6, marginBottom: 20,
            background: 'rgba(255,255,255,0.65)',
            borderRadius: 50, padding: 5,
          }}>
            {[['me', `Yo (${user})`, '🌸'], ['partner', partner, '💜']].map(([v, label, emoji]) => (
              <button key={v} onClick={() => setView(v)} style={{
                flex: 1, padding: '10px 6px', borderRadius: 50, border: 'none',
                background: view === v
                  ? `linear-gradient(135deg, ${P.purple}, ${P.pink})`
                  : 'transparent',
                color: view === v ? '#fff' : P.muted,
                fontFamily: "'Quicksand', sans-serif",
                fontWeight: 700, fontSize: 13,
                cursor: 'pointer', transition: 'all 0.2s',
              }}>{emoji} {label}</button>
            ))}
          </div>
        )}

        <div style={{ display: 'flex', flexDirection: 'column', gap: 11 }}>
          {ABOUT_PROMPTS.map((p, i) => (
            <Card key={i} style={{ animation: `fadeUp 0.3s ease-out ${i * 0.04}s both` }}>
              <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
                <span style={{ fontSize: 22, flexShrink: 0, marginTop: 2 }}>{p.e}</span>
                <div style={{ flex: 1 }}>
                  <p style={{ fontWeight: 700, color: P.purple, fontSize: 13, marginBottom: 5 }}>{p.q}</p>
                  {answers[i] ? (
                    <p style={{ color: P.text, fontSize: 14, lineHeight: 1.55 }}>{answers[i]}</p>
                  ) : (
                    <p style={{ color: P.muted, fontSize: 13, fontStyle: 'italic' }}>
                      {view === 'me' ? 'Toca + para responder...' : 'Aún no ha respondido...'}
                    </p>
                  )}
                </div>
                {view === 'me' && (
                  <button onClick={() => openEdit(i)} style={{
                    background: 'rgba(155,126,200,0.12)',
                    border: 'none', borderRadius: 50,
                    width: 32, height: 32, cursor: 'pointer',
                    fontSize: 15, display: 'flex', alignItems: 'center', justifyContent: 'center',
                    flexShrink: 0, color: P.purple, transition: 'all 0.18s',
                  }}>{mine[i] ? '✏️' : '+'}</button>
                )}
              </div>
            </Card>
          ))}
        </div>

        {/* Modal editar */}
        {active !== null && (
          <Modal onClose={() => setActive(null)}>
            <Card style={{ padding: '22px 20px' }}>
              <p style={{ fontWeight: 700, color: P.purple, marginBottom: 14, fontSize: 15 }}>
                {ABOUT_PROMPTS[active].e} {ABOUT_PROMPTS[active].q}
              </p>
              <Inp
                value={val}
                onChange={setVal}
                placeholder="Escribe lo que quieras... 🌸"
                multiline
                style={{ marginBottom: 14 }}
              />
              <div style={{ display: 'flex', gap: 8 }}>
                <Btn onClick={() => setActive(null)} variant="secondary" style={{ flex: 1 }}>Cancelar</Btn>
                <Btn onClick={save} style={{ flex: 2 }} disabled={!val.trim()}>Guardar 💜</Btn>
              </div>
            </Card>
          </Modal>
        )}
      </div>
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// PANTALLA: CANCIONES
// ─────────────────────────────────────────────────────────────────────────────
function SongsScreen({ user, partner, onBack }) {
  const [songs, setSongs]       = useState([])
  const [showAdd, setShowAdd]   = useState(false)
  const [form, setForm]         = useState({ title: '', artist: '', message: '' })
  const [loading, setLoading]   = useState(false)
  const [expanded, setExpanded] = useState(null)
  const [aiError, setAiError]   = useState('')

  const load = useCallback(() => {
    const s = sget('songs') || []
    setSongs(s)
  }, [])

 useEffect(() => {
  const unsub = listen("songs", data => {
    setSongs(data || [])
  })
  return () => unsub()
}, [])

  async function addSong() {
    if (!form.title.trim()) return
    setLoading(true)
    setAiError('')

    let info = { translation: null, meaning: 'Una canción llena de sentimientos especiales...', vibe: 'Emotiva 💫' }

    if (getApiKey()) {
      try {
        const ai = await askClaude(
          `Canción: "${form.title}" de "${form.artist || 'artista desconocido'}".
           Responde SOLO JSON válido sin markdown ni backticks:
           {"translation":"Si el título/letra es en otro idioma tradúcelo al español. Si ya es español pon null","meaning":"Párrafo poético (máx 80 palabras) sobre el significado emocional de esta canción","vibe":"2-3 palabras que describan el mood de la canción"}`,
          'Eres experto en música y letras. Responde SOLO con JSON válido, sin backticks, sin markdown.'
        )
        const clean = ai.replace(/```json|```/g, '').trim()
        info = JSON.parse(clean)
      } catch (e) {
        setAiError('No se pudo analizar la canción con IA, pero se guardó igual.')
      }
    }

    const song = {
      id: Date.now(),
      user,
      title: form.title.trim(),
      artist: form.artist.trim(),
      message: form.message.trim(),
      ...info,
      timestamp: new Date().toISOString(),
    }
    const upd = [song, ...songs]
    sset('songs', upd)
    setSongs(upd)
    setForm({ title: '', artist: '', message: '' })
    setShowAdd(false)
    setLoading(false)
  }

  return (
    <div style={{ minHeight: '100vh', padding: '24px 18px 48px', position: 'relative', zIndex: 1 }}>
      <div style={{ maxWidth: 420, margin: '0 auto' }}>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 22 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <BackBtn onBack={onBack} />
            <Title size={26}>Canciones 🎵</Title>
          </div>
          <Btn onClick={() => setShowAdd(true)} style={{ padding: '10px 16px', fontSize: 13 }}>
            + Agregar
          </Btn>
        </div>

        {songs.length === 0 ? (
          <Card style={{ textAlign: 'center', padding: 44 }}>
            <div style={{ fontSize: 52, marginBottom: 12 }}>🎶</div>
            <p style={{ color: P.muted, fontSize: 14, lineHeight: 1.6 }}>
              Aún no hay canciones.<br />¡Comparte la primera!
            </p>
          </Card>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {songs.map((s, i) => (
              <Card
                key={s.id}
                onClick={() => setExpanded(expanded === i ? null : i)}
                style={{ animation: `fadeUp 0.35s ease-out ${i * 0.05}s both` }}
              >
                <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
                  <span style={{ fontSize: 28, flexShrink: 0 }}>🎵</span>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, marginBottom: 2 }}>
                      <div>
                        <p style={{ fontWeight: 700, color: P.text, fontSize: 15, marginBottom: 2 }}>{s.title}</p>
                        {s.artist && <p style={{ color: P.muted, fontSize: 12 }}>{s.artist}</p>}
                      </div>
                      <span style={{
                        background: s.user === user
                          ? `linear-gradient(135deg, ${P.purple}, ${P.pink})`
                          : `linear-gradient(135deg, ${P.blue}, ${P.lavender})`,
                        color: '#fff', borderRadius: 50,
                        padding: '3px 10px', fontSize: 11,
                        fontWeight: 700, whiteSpace: 'nowrap', flexShrink: 0,
                        alignSelf: 'flex-start',
                      }}>{s.user}</span>
                    </div>

                    {s.vibe && (
                      <p style={{ color: P.muted, fontSize: 12, marginTop: 4, fontStyle: 'italic' }}>
                        ✨ {s.vibe}
                      </p>
                    )}

                    {expanded === i && (
                      <div style={{ marginTop: 14, display: 'flex', flexDirection: 'column', gap: 10, animation: 'fadeUp 0.22s ease-out' }}>
                        {s.translation && (
                          <div style={{ background: 'rgba(184,212,245,0.38)', borderRadius: 14, padding: '10px 14px' }}>
                            <p style={{ fontWeight: 700, color: P.blue, fontSize: 12, marginBottom: 4 }}>🌍 Traducción del título</p>
                            <p style={{ color: P.text, fontSize: 13, lineHeight: 1.5 }}>{s.translation}</p>
                          </div>
                        )}
                        {s.meaning && (
                          <div style={{ background: 'rgba(212,184,232,0.38)', borderRadius: 14, padding: '10px 14px' }}>
                            <p style={{ fontWeight: 700, color: P.purple, fontSize: 12, marginBottom: 4 }}>💜 Significado</p>
                            <p style={{ color: P.text, fontSize: 13, lineHeight: 1.55 }}>{s.meaning}</p>
                          </div>
                        )}
                        {s.message && (
                          <div style={{ background: 'rgba(245,212,232,0.45)', borderRadius: 14, padding: '10px 14px', borderLeft: `3px solid ${P.pink}` }}>
                            <p style={{ fontWeight: 700, color: P.pink, fontSize: 12, marginBottom: 4 }}>💌 Lo que quiero decirte con esta canción</p>
                            <p style={{ color: P.text, fontSize: 13, lineHeight: 1.55, fontStyle: 'italic' }}>"{s.message}"</p>
                          </div>
                        )}
                      </div>
                    )}

                    <p style={{ color: P.lavender, fontSize: 11, marginTop: 8 }}>
                      {expanded === i ? '▲ Ocultar' : '▼ Ver más'}
                    </p>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}

        {/* Modal agregar canción */}
        {showAdd && (
          <Modal onClose={() => !loading && setShowAdd(false)}>
            <Card style={{ padding: '22px 20px' }}>
              <h3 style={{ fontWeight: 700, color: P.purple, marginBottom: 16, fontSize: 16 }}>
                🎵 Agregar una canción
              </h3>
              <Inp
                value={form.title}
                onChange={v => setForm(p => ({ ...p, title: v }))}
                placeholder="Nombre de la canción *"
                style={{ marginBottom: 10 }}
              />
              <Inp
                value={form.artist}
                onChange={v => setForm(p => ({ ...p, artist: v }))}
                placeholder="Artista (opcional)"
                style={{ marginBottom: 10 }}
              />
              <Inp
                value={form.message}
                onChange={v => setForm(p => ({ ...p, message: v }))}
                placeholder="¿Qué quieres decirme con esta canción? 💌"
                multiline
                style={{ marginBottom: 16 }}
              />
              {aiError && <p style={{ color: '#D85A8A', fontSize: 12, marginBottom: 10 }}>{aiError}</p>}
              <div style={{ display: 'flex', gap: 8 }}>
                <Btn onClick={() => setShowAdd(false)} variant="secondary" style={{ flex: 1 }} disabled={loading}>
                  Cancelar
                </Btn>
                <Btn onClick={addSong} style={{ flex: 2 }} disabled={!form.title.trim()} loading={loading}>
                  {loading ? 'Analizando...' : 'Compartir 🎵'}
                </Btn>
              </div>
            </Card>
          </Modal>
        )}
      </div>
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// PANTALLA: IDEAS
// ─────────────────────────────────────────────────────────────────────────────
function IdeasScreen({ user, partner, onBack }) {
  const [ideas, setIdeas]       = useState([])
  const [showAdd, setShowAdd]   = useState(false)
  const [form, setForm]         = useState({ text: '', category: 'actividad' })
  const [aiIdeas, setAiIdeas]   = useState([])
  const [loadingAI, setLoadingAI] = useState(false)
  const [aiError, setAiError]   = useState('')

  const load = useCallback(() => {
    const d = sget('ideas') || []
    setIdeas(d)
  }, [])

 useEffect(() => {
  const unsub = listen("ideas", data => {
    setIdeas(data || [])
  })
  return () => unsub()
}, [])

  async function addIdea() {
    if (!form.text.trim()) return
    const idea = {
      id: Date.now(),
      user,
      text: form.text.trim(),
      category: form.category,
      timestamp: new Date().toISOString(),
      isAI: false,
    }
    const upd = [idea, ...ideas]
    sset('ideas', upd)
    setIdeas(upd)
    setForm({ text: '', category: 'actividad' })
    setShowAdd(false)
  }

  async function getAI() {
    if (!getApiKey()) {
      setAiError('Configura tu API key primero (botón ⚙️ en el inicio).')
      return
    }
    setLoadingAI(true)
    setAiError('')
    try {
      const result = await askClaude(
        `Somos una pareja en una relación a distancia (no podemos vernos en persona seguido).
         Danos 6 ideas creativas y románticas para hacer juntos de forma virtual:
         actividades online, películas/animes para ver sincronizados, juegos en línea,
         detalles románticos digitales, etc.
         Responde SOLO JSON sin markdown ni backticks:
         {"ideas":[{"text":"descripción breve de la idea","category":"actividad|pelicula|juego|otro","emoji":"un emoji"}]}`,
        'Eres experto en relaciones a distancia y amor romántico. Responde SOLO JSON válido.'
      )
      const clean = result.replace(/```json|```/g, '').trim()
      const parsed = JSON.parse(clean)
      setAiIdeas(parsed.ideas || [])
    } catch {
      setAiError('No se pudieron obtener ideas. Verifica tu API key.')
    }
    setLoadingAI(false)
  }

  function saveAI(idea) {
    const obj = {
      id: Date.now(),
      user: '✨ IA',
      text: idea.text,
      category: idea.category,
      timestamp: new Date().toISOString(),
      isAI: true,
    }
    const upd = [obj, ...ideas]
    sset('ideas', upd)
    setIdeas(upd)
    setAiIdeas(prev => prev.filter(x => x !== idea))
  }

  const grouped = CATS
    .map(c => ({ ...c, items: ideas.filter(i => i.category === c.id) }))
    .filter(g => g.items.length > 0)

  return (
    <div style={{ minHeight: '100vh', padding: '24px 18px 48px', position: 'relative', zIndex: 1 }}>
      <div style={{ maxWidth: 420, margin: '0 auto' }}>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <BackBtn onBack={onBack} />
            <Title size={26}>Ideas 💡</Title>
          </div>
          <Btn onClick={() => setShowAdd(true)} style={{ padding: '10px 16px', fontSize: 13 }}>
            + Agregar
          </Btn>
        </div>

        {/* Card IA */}
        <Card style={{
          marginBottom: 18,
          background: `linear-gradient(135deg, rgba(184,212,245,0.5), rgba(212,184,232,0.5))`,
          textAlign: 'center',
        }}>
          <p style={{ color: P.purple, fontWeight: 700, fontSize: 14, marginBottom: 12 }}>
            ✨ ¿Necesitan inspiración?
          </p>
          <Btn onClick={getAI} loading={loadingAI} disabled={loadingAI} style={{ width: '100%' }}>
            {loadingAI ? 'Pensando ideas...' : 'Pídele ideas a la IA 🌟'}
          </Btn>
          {aiError && <p style={{ color: '#D85A8A', fontSize: 12, marginTop: 10 }}>{aiError}</p>}
        </Card>

        {/* Sugerencias IA */}
        {aiIdeas.length > 0 && (
          <div style={{ marginBottom: 18 }}>
            <p style={{ fontWeight: 700, color: P.purple, fontSize: 13, marginBottom: 10 }}>
              ✨ Ideas para ustedes — guarda las que quieran:
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
              {aiIdeas.map((idea, i) => (
                <Card key={i} style={{ animation: `fadeUp 0.3s ease-out ${i * 0.05}s both` }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <span style={{ fontSize: 22, flexShrink: 0 }}>{idea.emoji || '💫'}</span>
                    <p style={{ color: P.text, fontSize: 13, flex: 1, lineHeight: 1.45 }}>{idea.text}</p>
                    <button onClick={() => saveAI(idea)} style={{
                      background: `linear-gradient(135deg, ${P.purple}, ${P.pink})`,
                      border: 'none', borderRadius: 50,
                      width: 30, height: 30, cursor: 'pointer',
                      color: '#fff', fontSize: 16, flexShrink: 0,
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                    }}>+</button>
                  </div>
                </Card>
              ))}
            </div>
          </div>
        )}

        {/* Empty */}
        {ideas.length === 0 && aiIdeas.length === 0 && (
          <Card style={{ textAlign: 'center', padding: 44 }}>
            <div style={{ fontSize: 52, marginBottom: 12 }}>💡</div>
            <p style={{ color: P.muted, fontSize: 14, lineHeight: 1.6 }}>
              Aún no hay ideas.<br />¡Agrega la primera o pídele a la IA!
            </p>
          </Card>
        )}

        {/* Ideas por categoría */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          {grouped.map(g => (
            <div key={g.id}>
              <p style={{ fontWeight: 700, color: P.purple, fontSize: 13, marginBottom: 8 }}>{g.label}</p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {g.items.map((idea, i) => (
                  <Card key={idea.id} style={{ background: g.color, animation: `fadeUp 0.3s ease-out ${i * 0.05}s both` }}>
                    <p style={{ color: P.text, fontSize: 14, marginBottom: 4, lineHeight: 1.45 }}>{idea.text}</p>
                    <p style={{ color: P.muted, fontSize: 11 }}>
                      {idea.isAI ? '✨ Sugerida por IA' : `Por ${idea.user}`}
                    </p>
                  </Card>
                ))}
              </div>
            </div>
          ))}
        </div>

        {/* Modal agregar */}
        {showAdd && (
          <Modal onClose={() => setShowAdd(false)}>
            <Card style={{ padding: '22px 20px' }}>
              <h3 style={{ fontWeight: 700, color: P.purple, marginBottom: 14, fontSize: 16 }}>
                💡 Nueva idea
              </h3>
              <div style={{ display: 'flex', gap: 7, flexWrap: 'wrap', marginBottom: 12 }}>
                {CATS.map(c => (
                  <button key={c.id} onClick={() => setForm(p => ({ ...p, category: c.id }))} style={{
                    background: form.category === c.id ? c.color : 'rgba(255,255,255,0.85)',
                    border: `1.5px solid ${c.color.replace('0.5', '0.75')}`,
                    borderRadius: 50, padding: '7px 13px',
                    cursor: 'pointer',
                    fontFamily: "'Quicksand', sans-serif",
                    fontSize: 12, fontWeight: 700, color: P.text,
                    transition: 'all 0.18s',
                  }}>{c.label}</button>
                ))}
              </div>
              <Inp
                value={form.text}
                onChange={v => setForm(p => ({ ...p, text: v }))}
                placeholder="¿Cuál es la idea? 💫"
                multiline
                style={{ marginBottom: 14 }}
              />
              <div style={{ display: 'flex', gap: 8 }}>
                <Btn onClick={() => setShowAdd(false)} variant="secondary" style={{ flex: 1 }}>Cancelar</Btn>
                <Btn onClick={addIdea} style={{ flex: 2 }} disabled={!form.text.trim()}>Guardar 💡</Btn>
              </div>
            </Card>
          </Modal>
        )}
      </div>
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// APP ROOT
// ─────────────────────────────────────────────────────────────────────────────
export default function App() {
  const [screen, setScreen]       = useState('boot') // boot | apikey | login | home | about | songs | ideas
  const [user, setUser]           = useState(null)
  const [registered, setRegistered] = useState([])

  // Arranque: revisar si ya hay sesión guardada
  useEffect(() => {
    const apiKeyDone = localStorage.getItem('ns_apikey_configured') === 'true'
    const savedUser  = lget('session_user')
    useEffect(() => {
  const unsub = listen("registered_users", data => {
    setRegistered(data || [])
  })
  return () => unsub()
}, [])

    setRegistered(users)

    if (!apiKeyDone) {
      setScreen('apikey')
    } else if (savedUser && users.includes(savedUser)) {
      setUser(savedUser)
      setScreen('home')
    } else {
      setScreen('login')
    }
  }, [])

  function handleApiKeyDone() {
    localStorage.setItem('ns_apikey_configured', 'true')
    const savedUser = lget('session_user')
    const users     = sget('registered_users') || []
    setRegistered(users)
    if (savedUser && users.includes(savedUser)) {
      setUser(savedUser)
      setScreen('home')
    } else {
      setScreen('login')
    }
  }

  function handleLogin(name) {
    let list = [...registered]
    if (!list.includes(name)) {
      list.push(name)
      sset('registered_users', list)
    }
    lset('session_user', name)
    setUser(name)
    setRegistered([...list])
    setScreen('home')
  }

  function handleLogout() {
    ldel('session_user')
    setUser(null)
    setScreen('login')
  }

  function handleSettings() {
    setScreen('apikey')
  }

  const partner = registered.find(u => u !== user) || null

  const bgStyle = {
    minHeight: '100vh',
    background: `linear-gradient(145deg, ${P.bg1} 0%, ${P.bg2} 50%, ${P.bg3} 100%)`,
    position: 'relative',
    overflowX: 'hidden',
  }

  if (screen === 'boot') return <div style={bgStyle} />

  return (
    <div style={bgStyle}>
      <Bubbles />

      {screen === 'apikey' && (
        <ApiKeyScreen onDone={handleApiKeyDone} />
      )}
      {screen === 'login' && (
        <LoginScreen onLogin={handleLogin} registered={registered} />
      )}
      {screen === 'home' && (
        <HomeScreen
          user={user}
          partner={partner}
          onNav={setScreen}
          onLogout={handleLogout}
          onSettings={handleSettings}
        />
      )}
      {screen === 'about' && (
        <AboutScreen user={user} partner={partner} onBack={() => setScreen('home')} />
      )}
      {screen === 'songs' && (
        <SongsScreen user={user} partner={partner} onBack={() => setScreen('home')} />
      )}
      {screen === 'ideas' && (
        <IdeasScreen user={user} partner={partner} onBack={() => setScreen('home')} />
      )}
    </div>
  )
}

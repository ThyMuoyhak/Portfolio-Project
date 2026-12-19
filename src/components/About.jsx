import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import './About.css';

const About = () => {
  const [isVisible, setIsVisible] = useState(false);
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [password, setPassword] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [showResume, setShowResume] = useState(false);

  const canvasRef = useRef(null);
  const sectionRef = useRef(null);
  const passwordInputRef = useRef(null);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;
    const observer = new IntersectionObserver(([entry]) => setIsVisible(entry.isIntersecting), { threshold: 0.3 });
    observer.observe(section);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (showPasswordModal && passwordInputRef.current) {
      passwordInputRef.current.focus();
    }
  }, [showPasswordModal]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') {
        if (showResume) setShowResume(false);
        else if (showPasswordModal) {
          setShowPasswordModal(false);
          setPassword('');
          setPasswordError('');
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [showResume, showPasswordModal]);

  const handleResumeClick = (e) => {
    e.preventDefault();
    setPassword('');
    setPasswordError('');
    setShowPasswordModal(true);
  };

  const handlePasswordSubmit = (e) => {
    e.preventDefault();
    if (password === '11112222') {
      setShowPasswordModal(false);
      setPassword('');
      setPasswordError('');
      setShowResume(true);
    } else {
      setPasswordError('Incorrect password. Please try again.');
    }
  };

  const closePasswordModal = () => {
    setShowPasswordModal(false);
    setPassword('');
    setPasswordError('');
  };

  // ... (keep your existing canvas useEffect exactly as it was) ...
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let animationId;
    let isRunning = true;

    const dpr = window.devicePixelRatio || 1;
    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      canvas.width = rect.width * dpr;
      canvas.height = rect.height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const points = [];
    const radius = 160;
    for (let i = 0; i < 350; i++) {
      const phi = Math.acos(1 - 2 * (i + 0.5) / 350);
      const theta = Math.PI * (1 + Math.sqrt(5)) * i;
      points.push({
        x: radius * Math.sin(phi) * Math.cos(theta),
        y: radius * Math.sin(phi) * Math.sin(theta),
        z: radius * Math.cos(phi),
      });
    }

    let rotX = 0, rotY = 0;
    const rotateX = (p, a) => {
      const cos = Math.cos(a), sin = Math.sin(a);
      return { x: p.x, y: p.y * cos - p.z * sin, z: p.y * sin + p.z * cos };
    };
    const rotateY = (p, a) => {
      const cos = Math.cos(a), sin = Math.sin(a);
      return { x: p.x * cos - p.z * sin, y: p.y, z: p.x * sin + p.z * cos };
    };

    const draw = () => {
      if (!isRunning) return;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const cx = canvas.width / dpr / 2, cy = canvas.height / dpr / 2;
      rotX += 0.003; rotY += 0.005;

      const computedStyle = getComputedStyle(document.body);
      const lineColor = computedStyle.getPropertyValue('--globe-line').trim();
      const dotColor = computedStyle.getPropertyValue('--globe-dot').trim();

      const projected = points.map(p => {
        let pt = rotateX(p, rotX);
        pt = rotateY(pt, rotY);
        const fov = 600;
        const scale = fov / (fov + pt.z);
        return { x: pt.x * scale + cx, y: pt.y * scale + cy, z: pt.z, scale };
      });
      projected.sort((a, b) => b.z - a.z);

      for (let i = 0; i < projected.length; i++) {
        for (let j = i + 1; j < projected.length; j++) {
          const dx = projected[i].x - projected[j].x;
          const dy = projected[i].y - projected[j].y;
          if (Math.sqrt(dx * dx + dy * dy) < 40) {
            ctx.strokeStyle = lineColor;
            ctx.lineWidth = 0.6;
            ctx.beginPath();
            ctx.moveTo(projected[i].x, projected[i].y);
            ctx.lineTo(projected[j].x, projected[j].y);
            ctx.stroke();
          }
        }
      }
      projected.forEach(p => {
        ctx.fillStyle = dotColor;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 1.5 * p.scale, 0, Math.PI * 2);
        ctx.fill();
      });
      animationId = requestAnimationFrame(draw);
    };

    draw();
    const observer = new IntersectionObserver(([entry]) => {
      isRunning = entry.isIntersecting;
      if (isRunning) draw();
    });
    observer.observe(canvas);
    return () => {
      cancelAnimationFrame(animationId);
      observer.disconnect();
      window.removeEventListener('resize', resize);
    };
  }, []);

  // Portal-rendered modals escape scroll-container stacking context
  const modals = (
    <>
      {showPasswordModal && (
        <div
          className="password-modal-overlay"
          onClick={closePasswordModal}
          role="dialog"
          aria-modal="true"
          aria-label="Enter password"
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 100000,
            background: 'rgba(0, 0, 0, 0.75)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '1rem',
          }}
        >
          <div
            className="password-modal"
            onClick={(e) => e.stopPropagation()}
            style={{
              width: '100%',
              maxWidth: '420px',
              background: '#0f172a',
              border: '1px solid rgba(56, 189, 248, 0.35)',
              borderRadius: '16px',
              padding: '1.75rem',
              boxShadow: '0 20px 50px rgba(0, 0, 0, 0.6)',
              color: '#fff',
            }}
          >
            <h3 style={{ margin: '0 0 0.5rem', fontSize: '1.25rem', fontWeight: 700 }}>
              Password Required
            </h3>
            <p style={{ margin: '0 0 1.25rem', color: '#94a3b8', fontSize: '0.95rem' }}>
              Enter the password to view the resume.
            </p>
            <form onSubmit={handlePasswordSubmit}>
              <input
                ref={passwordInputRef}
                type="password"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (passwordError) setPasswordError('');
                }}
                placeholder="Enter password"
                autoComplete="off"
                style={{
                  width: '100%',
                  boxSizing: 'border-box',
                  padding: '0.85rem 1rem',
                  borderRadius: '10px',
                  border: passwordError
                    ? '1px solid #ef4444'
                    : '1px solid rgba(148, 163, 184, 0.35)',
                  background: 'rgba(15, 23, 42, 0.9)',
                  color: '#fff',
                  fontSize: '1rem',
                  outline: 'none',
                  marginBottom: passwordError ? '0.5rem' : '1rem',
                }}
              />
              {passwordError && (
                <p style={{ color: '#ef4444', fontSize: '0.85rem', margin: '0 0 1rem' }}>
                  {passwordError}
                </p>
              )}
              <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end' }}>
                <button
                  type="button"
                  onClick={closePasswordModal}
                  style={{
                    padding: '0.75rem 1.25rem',
                    borderRadius: '10px',
                    border: '1px solid rgba(148, 163, 184, 0.35)',
                    background: 'transparent',
                    color: '#cbd5e1',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  style={{
                    padding: '0.75rem 1.25rem',
                    borderRadius: '10px',
                    border: 'none',
                    background: 'linear-gradient(135deg, #1d4ed8, #38bdf8)',
                    color: '#fff',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  View Resume
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showResume && (
        <div
          className="resume-modal-overlay"
          onClick={() => setShowResume(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Resume"
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 100001,
            background: 'rgba(0, 0, 0, 0.95)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '1rem',
            cursor: 'zoom-out',
          }}
        >
          <img
            src="/img/resume/resume.jpg"
            alt="Resume"
            onClick={(e) => e.stopPropagation()}
            style={{
              maxWidth: '100%',
              maxHeight: '100%',
              width: 'auto',
              height: 'auto',
              objectFit: 'contain',
              borderRadius: '8px',
              boxShadow: '0 10px 40px rgba(0, 0, 0, 0.6)',
              cursor: 'default',
            }}
          />
          <button
            type="button"
            onClick={() => setShowResume(false)}
            aria-label="Close resume"
            style={{
              position: 'fixed',
              top: '1rem',
              right: '1rem',
              width: '42px',
              height: '42px',
              borderRadius: '50%',
              border: 'none',
              background: 'rgba(255, 255, 255, 0.15)',
              color: '#fff',
              fontSize: '1.6rem',
              lineHeight: 1,
              cursor: 'pointer',
            }}
          >
            ×
          </button>
        </div>
      )}
    </>
  );

  return (
    <>
      <section id="about" className={`about ${isVisible ? 'visible' : ''}`} ref={sectionRef}>
        <div className="container about-2col">
          <div className="about-visual-col">
            <div className="about-sphere-container"><canvas ref={canvasRef} className="sphere-canvas"></canvas></div>
          </div>
          <div className="about-text-col">
            <div className="about-eyebrow"><span className="about-eyebrow-line"></span>About Me</div>
            <h2 className="about-title">Hi, I'm <span className="about-name">Isaac Ear</span></h2>
            <div className="about-bio">
              <p className="about-text">
                Trained as an architect, I spent fifteen years turning vision into built
                reality—not only at the drafting table, but as an entrepreneur running
                my own business. Over a decade and a half, I learned that building a
                company follows many of the same principles as designing a structure:
                it requires a clear blueprint, disciplined execution, adaptability when
                ground conditions change, and the resilience to keep building through
                every market cycle.
              </p>
              <p className="about-text">
                My foundation in architecture taught me how to balance aesthetics with
                function, manage complex timelines, and coordinate multidisciplinary
                teams under real-world constraints. Stepping into business leadership
                meant expanding that mindset beyond design—taking full responsibility
                for client acquisition, financial management, operations, risk, and long-term
                strategy.
              </p>
            </div>
            <div className="about-actions">
              <a
                href="#"
                className="about-btn primary"
                onClick={handleResumeClick}
              >
                Let's Work Together
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Render modals directly into document.body so header cannot overlap them */}
      {createPortal(modals, document.body)}
    </>
  );
};

export default About;
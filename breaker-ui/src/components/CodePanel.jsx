import { useState } from 'react'

const SAMPLE = `class CircuitBreaker:
    def __init__(self, threshold=5):
        self.errors = 0
        self.threshold = threshold
        self.state = 'CLOSED'

    def call(self, fn, *args, **kwargs):
        if self.state == 'OPEN':
            raise Exception('circuit open')
        try:
            result = fn(*args, **kwargs)
            self.errors = 0
            if self.state == 'HALF-OPEN':
                self.state = 'CLOSED'
            return result
        except Exception:
            self.errors += 1
            if self.errors >= self.threshold:
                self.state = 'OPEN'
            raise
`;

export default function CodePanel(){
  const [copied, setCopied] = useState(false)
  async function copy(){
    await navigator.clipboard.writeText(SAMPLE)
    setCopied(true)
    setTimeout(()=>setCopied(false),1400)
  }

  return (
    <div className="panel">
      <h4>Example Implementation</h4>
      <p className="muted">Simplified Python circuit breaker snippet.</p>
      <pre className="code-block">{SAMPLE}</pre>
      <div style={{display:'flex',justifyContent:'flex-end',marginTop:8}}>
        <button className="copy-btn" onClick={copy}>{copied? 'Copied' : 'Copy'}</button>
      </div>
    </div>
  )
}

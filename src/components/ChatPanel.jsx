/**
 * ChatPanel.jsx — Message list with tool-call bubble types.
 *
 * Message roles:
 *   user       — user input (right, blue)
 *   assistant  — AI text reply (left, cyan)
 *   tool-call  — action being executed (left, orange)
 *   tool-ok    — success result (left, green)
 *   tool-err   — error result (left, red)
 */
import React, { useEffect, useRef } from 'react';

function Timestamp({ time }) {
  return <span className="msg-time">{time}</span>;
}

function ThinkingBubble() {
  return (
    <div className="msg-row msg-row--ai">
      <div className="msg-avatar msg-avatar--ai">AI</div>
      <div className="msg-body">
        <div className="msg-bubble msg-bubble--ai msg-bubble--thinking">
          <span className="dot-pulse" />
          <span className="dot-pulse dot-pulse--2" />
          <span className="dot-pulse dot-pulse--3" />
        </div>
      </div>
    </div>
  );
}

function InterimBubble({ text }) {
  if (!text) return null;
  return (
    <div className="msg-row msg-row--user">
      <div className="msg-body">
        <div className="msg-bubble msg-bubble--interim">{text}</div>
      </div>
      <div className="msg-avatar msg-avatar--user">TÚ</div>
    </div>
  );
}

function ToolCallBubble({ msg }) {
  const [action, ...rest] = msg.content.split('\n');
  const detail = rest.join('\n');
  return (
    <div className="msg-row msg-row--ai">
      <div className="msg-avatar msg-avatar--tool">⚙</div>
      <div className="msg-body">
        <Timestamp time={msg.time} />
        <div className="msg-bubble msg-bubble--tool-call">
          <span className="tool-action">{action}</span>
          {detail && <code className="tool-detail">{detail}</code>}
        </div>
      </div>
    </div>
  );
}

function ToolResultBubble({ msg, isError }) {
  return (
    <div className="msg-row msg-row--ai">
      <div className={`msg-avatar ${isError ? 'msg-avatar--err' : 'msg-avatar--ok'}`}>
        {isError ? '✗' : '✓'}
      </div>
      <div className="msg-body">
        <div className={`msg-bubble ${isError ? 'msg-bubble--tool-err' : 'msg-bubble--tool-ok'}`}>
          <pre className="tool-result">{msg.content}</pre>
        </div>
      </div>
    </div>
  );
}

export default function ChatPanel({ messages, isLoading, interimText }) {
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading, interimText]);

  return (
    <div className="chat-panel">
      {messages.length === 0 && !isLoading && (
        <div className="chat-empty">
          <p>Sistema en espera.<br />Escribe, habla, o activa el modo manos libres.</p>
        </div>
      )}

      {messages.map((msg) => {
        if (msg.role === 'tool-call') return <ToolCallBubble key={msg.id} msg={msg} />;
        if (msg.role === 'tool-ok')   return <ToolResultBubble key={msg.id} msg={msg} isError={false} />;
        if (msg.role === 'tool-err')  return <ToolResultBubble key={msg.id} msg={msg} isError={true} />;

        const isUser = msg.role === 'user';
        return (
          <div key={msg.id} className={`msg-row ${isUser ? 'msg-row--user' : 'msg-row--ai'}`}>
            {!isUser && <div className="msg-avatar msg-avatar--ai">AI</div>}
            <div className="msg-body">
              <Timestamp time={msg.time} />
              <div className={`msg-bubble ${isUser ? 'msg-bubble--user' : 'msg-bubble--ai'}`}>
                {msg.content}
              </div>
            </div>
            {isUser && <div className="msg-avatar msg-avatar--user">TÚ</div>}
          </div>
        );
      })}

      {interimText && <InterimBubble text={interimText} />}
      {isLoading && <ThinkingBubble />}
      <div ref={bottomRef} />
    </div>
  );
}

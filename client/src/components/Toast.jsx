import { useApp } from '../context/AppContext.jsx';
import './Toast.css';

export default function Toast() {
  const { toast, clearToast } = useApp();
  if (!toast) return null;
  return (
    <div className={`toast toast-${toast.type}`} role="status" aria-live="polite" onClick={clearToast}>
      <span className="toast-dot" />
      <span className="toast-msg">{toast.message}</span>
    </div>
  );
}

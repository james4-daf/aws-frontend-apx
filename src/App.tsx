import { useEffect, useState } from 'react';
import { useAuth } from './auth/AuthContext';

type Note = {
  id: string;
  title: string;
  image_url?: string | null;
};

const API_URL = 'https://pemwl47brh.execute-api.us-east-1.amazonaws.com';

function App() {
  const { token, isAuthenticated, login, logout } = useAuth();
  const [notes, setNotes] = useState<Note[]>([]);
  const [file, setFile] = useState<File | null>(null);
  const [title, setTitle] = useState<string>('');
  const [notesError, setNotesError] = useState<string | null>(null);

  const clearSession = () => {
    localStorage.removeItem('token');
  };

  const uploadFile = async (): Promise<string | null> => {
    if (!file) return null;

    const res = await fetch(`${API_URL}/upload-url`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        fileType: file.type,
      }),
    });

    const { uploadUrl, fileUrl } = await res.json();

    await fetch(uploadUrl, {
      method: 'PUT',
      headers: {
        'Content-Type': file.type,
      },
      body: file,
    });

    return fileUrl;
  };

  const fetchNotes = async (): Promise<void> => {
    setNotesError(null);
    const res = await fetch(`${API_URL}/notes`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
    const raw = await res.text();
    if (res.status === 401) {
      clearSession();
    }
    if (!res.ok) {
      let message = `Notes API error: ${res.status}`;
      try {
        const body = raw ? JSON.parse(raw) : null;
        if (body?.message) message = body.message;
        else if (typeof body?.error === 'string') message = body.error;
      } catch {
        if (raw) message = `${message} — ${raw.slice(0, 200)}`;
      }
      setNotesError(message);
      setNotes([]);
      return;
    }
    try {
      const data: Note[] = raw ? JSON.parse(raw) : [];
      setNotes(Array.isArray(data) ? data : []);
    } catch {
      setNotesError('Invalid response from notes API');
      setNotes([]);
    }
  };

  const createNote = async (): Promise<void> => {
    const imageUrl = await uploadFile();
    const res = await fetch(`${API_URL}/notes`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ title, imageUrl }),
    });
    const newNote: Note = await res.json();
    setNotes((prev) => [newNote, ...prev]);
    setTitle('');
    setFile(null);
  };

  useEffect(() => {
    if (!token) return;
    fetchNotes();
  }, [token]);

  return (
    <div style={{ padding: 40 }}>
      {!isAuthenticated && <button onClick={login}>Login</button>}
      {isAuthenticated && <button onClick={logout}>Logout</button>}
      {isAuthenticated && (
        <>
          <h1>File Notes</h1>
          {notesError && (
            <p style={{ color: 'crimson', marginBottom: 12 }}>{notesError}</p>
          )}

          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Note title"
          />

          <button onClick={createNote}>Add</button>

          <ul>
            {notes.map((note) => (
              <div key={note.id} style={{ marginBottom: 20 }}>
                <li>{note.title}</li>
                {note.image_url && (
                  <img
                    src={note?.image_url}
                    alt="Uploaded file"
                    height={100}
                    width={100}
                  />
                )}
              </div>
            ))}
          </ul>
          <input
            type="file"
            onChange={(e) => {
              if (e.target.files) {
                setFile(e.target.files[0]);
              }
            }}
          />
        </>
      )}
    </div>
  );
}

export default App;

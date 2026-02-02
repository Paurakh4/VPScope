import { useState } from 'react'
import { Send, User } from 'lucide-react'
import { format } from 'date-fns'

interface Note {
  id: string
  content: string
  timestamp: number
  author: string
}

export function ServerNotes() {
  const [notes, setNotes] = useState<Note[]>([
    { id: '1', content: 'Initial server setup completed successfully.', timestamp: Date.now() - 10000000, author: 'DevOps Team' },
    { id: '2', content: 'Scheduled maintenance for next Tuesday.', timestamp: Date.now() - 5000000, author: 'Admin' },
  ])
  const [newNote, setNewNote] = useState('')

  const handleAddNote = (e: React.FormEvent) => {
    e.preventDefault()
    if (!newNote.trim()) return

    const note: Note = {
      id: Date.now().toString(),
      content: newNote,
      timestamp: Date.now(),
      author: 'You', // Mock user
    }

    setNotes([...notes, note])
    setNewNote('')
  }

  return (
    <div className="flex flex-col h-[600px] bg-surface-container-low rounded-[2.5rem] overflow-hidden border-none shadow-sm animate-in fade-in slide-in-from-bottom-4 duration-500 delay-100">
      <div className="p-6 border-b border-outline-variant/30 bg-surface-container">
        <h3 className="font-bold text-xl">Team Notes</h3>
        <p className="text-sm text-outline-variant">Collaborate and keep track of server changes.</p>
      </div>

      <div className="flex-1 overflow-y-auto p-8 space-y-8 bg-surface-container-low">
        {notes.map((note) => (
          <div key={note.id} className={`flex gap-4 ${note.author === 'You' ? 'flex-row-reverse' : ''}`}>
            <div className={`w-12 h-12 rounded-full flex items-center justify-center shrink-0 shadow-sm ${
                note.author === 'You' ? 'bg-primary text-primary-foreground' : 'bg-tertiary-container text-tertiary-container-foreground'
            }`}>
              <User className="w-6 h-6" />
            </div>
            
            <div className={`flex flex-col max-w-[80%] ${note.author === 'You' ? 'items-end' : 'items-start'}`}>
                <div className="flex items-center gap-2 mb-2 px-1">
                    <span className="text-xs font-bold text-foreground">{note.author}</span>
                    <span className="text-xs text-outline-variant">{format(note.timestamp, 'MMM d, h:mm a')}</span>
                </div>
                <div className={`p-5 rounded-[1.5rem] text-sm leading-relaxed shadow-sm ${
                    note.author === 'You' 
                        ? 'bg-primary text-primary-foreground rounded-tr-sm' 
                        : 'bg-surface text-foreground rounded-tl-sm'
                }`}>
                    {note.content}
                </div>
            </div>
          </div>
        ))}
      </div>

      <form onSubmit={handleAddNote} className="p-6 bg-surface-container border-t border-outline-variant/30 flex gap-4">
        <input
          type="text"
          value={newNote}
          onChange={(e) => setNewNote(e.target.value)}
          placeholder="Type a note..."
          className="flex-1 bg-surface-variant/50 border-none rounded-full px-8 py-4 text-sm focus:ring-2 focus:ring-primary focus:outline-none transition-all placeholder:text-outline-variant"
        />
        <button 
          type="submit"
          disabled={!newNote.trim()}
          className="p-4 rounded-full bg-primary text-primary-foreground hover:brightness-110 disabled:opacity-50 disabled:cursor-not-allowed transition-all active:scale-95 shadow-lg shadow-primary/20"
        >
          <Send className="w-6 h-6" />
        </button>
      </form>
    </div>
  )
}

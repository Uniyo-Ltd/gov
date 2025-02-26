'use client';

import { motion } from 'framer-motion';
import { useState } from 'react';

export interface Comment {
  id: string;
  author: string;
  content: string;
  timestamp: string;
  likes: number;
  isLiked: boolean;
}

interface CommentSectionProps {
  comments: Comment[];
  onAddComment: (comment: Omit<Comment, 'id' | 'timestamp' | 'likes' | 'isLiked'>) => void;
  onLikeComment: (id: string) => void;
}

export default function CommentSection({ comments, onAddComment, onLikeComment }: CommentSectionProps) {
  const [author, setAuthor] = useState('');
  const [content, setContent] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!author.trim()) {
      setError('Įveskite vardą');
      return;
    }
    
    if (!content.trim()) {
      setError('Įveskite komentarą');
      return;
    }
    
    onAddComment({
      author: author.trim(),
      content: content.trim()
    });
    
    setAuthor('');
    setContent('');
    setError('');
  };

  // Format date for display
  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('lt-LT', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  return (
    <div className="bg-black/50 rounded-xl overflow-hidden border border-teal/20 shadow-glow-teal">
      <div className="p-6 border-b border-teal/20 bg-gradient-to-r from-deep-blue/80 to-deep-blue/30">
        <h3 className="text-2xl font-light text-white">
          Komentarai <span className="text-teal font-medium">({comments.length})</span>
        </h3>
      </div>
      
      {/* Comment form */}
      <form onSubmit={handleSubmit} className="p-6 border-b border-teal/20">
        <div className="mb-5">
          <input
            type="text"
            value={author}
            onChange={(e) => setAuthor(e.target.value)}
            placeholder="Jūsų vardas"
            className="w-full bg-white/10 border border-teal/30 rounded-lg p-4 text-white placeholder-white/60 focus:outline-none focus:ring-2 focus:ring-teal/50 text-base"
          />
        </div>
        
        <div className="mb-5">
          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Jūsų komentaras apie šį korupcijos atvejį..."
            rows={4}
            className="w-full bg-white/10 border border-teal/30 rounded-lg p-4 text-white placeholder-white/60 focus:outline-none focus:ring-2 focus:ring-teal/50 text-base"
          />
        </div>
        
        {error && (
          <div className="mb-5 p-4 bg-bright-red/20 border border-bright-red/30 rounded-lg text-bright-red text-center">
            {error}
          </div>
        )}
        
        <button
          type="submit"
          className="w-full bg-teal hover:bg-teal/80 text-white font-medium py-4 px-6 rounded-lg transition-colors text-lg shadow-glow-teal"
        >
          Pateikti komentarą
        </button>
      </form>
      
      {/* Comments list */}
      <div className="divide-y divide-teal/20">
        {comments.length === 0 ? (
          <div className="p-8 text-center text-white/70 text-lg">
            Dar nėra komentarų. Būkite pirmas!
          </div>
        ) : (
          comments.map((comment) => (
            <motion.div
              key={comment.id}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.3 }}
              className="p-6 hover:bg-white/5 transition-colors"
            >
              <div className="flex justify-between items-start mb-3">
                <div className="font-medium text-teal text-lg">{comment.author}</div>
                <div className="text-white/60 text-base">{formatDate(comment.timestamp)}</div>
              </div>
              
              <div className="text-white text-base leading-relaxed mb-4">{comment.content}</div>
              
              <div className="flex items-center justify-between">
                <button
                  onClick={() => onLikeComment(comment.id)}
                  className={`flex items-center space-x-2 ${
                    comment.isLiked ? 'text-teal' : 'text-white/70 hover:text-teal'
                  } transition-colors`}
                >
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    className="h-6 w-6"
                    viewBox="0 0 20 20"
                    fill="currentColor"
                  >
                    <path
                      d="M2 10.5a1.5 1.5 0 113 0v6a1.5 1.5 0 01-3 0v-6zM6 10.333v5.43a2 2 0 001.106 1.79l.05.025A4 4 0 008.943 18h5.416a2 2 0 001.962-1.608l1.2-6A2 2 0 0015.56 8H12V4a2 2 0 00-2-2 1 1 0 00-1 1v.667a4 4 0 01-.8 2.4L6.8 7.933a4 4 0 00-.8 2.4z"
                    />
                  </svg>
                  <span className="text-base">{comment.likes}</span>
                </button>
                
                <div className="text-white/50 text-sm bg-black/30 px-3 py-1 rounded-full">
                  #{comment.id.slice(0, 8)}
                </div>
              </div>
            </motion.div>
          ))
        )}
      </div>
    </div>
  );
} 
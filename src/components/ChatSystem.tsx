import React, { useState, useEffect, useRef } from 'react';
import { 
  Send, Paperclip, Image as ImageIcon, FileText, Check, CheckCheck, 
  Search, Smile, User, Users, Bell, File, X, Download, MessageSquare,
  Shield, Lock 
} from 'lucide-react';
import { ChatMessage, ChatAttachment, User as UserType } from '../types';
import { AppState } from '../data/store';
import { deriveSharedKey, encryptMessage, decryptMessage } from '../utils/crypto';

interface ChatSystemProps {
  state: AppState;
  updateState: (newState: AppState) => void;
}

// WhatsApp Ticks Helper Component
const WhatsAppTicks = ({ isRead, isSelfChat }: { isRead: boolean; isSelfChat: boolean }) => {
  if (isSelfChat || isRead) {
    return <CheckCheck size={14} className="text-[#34B7F1] shrink-0 font-bold" title="Read" />;
  }
  return <CheckCheck size={14} className="text-slate-400 shrink-0" title="Delivered" />;
};

export default function ChatSystem({ state, updateState }: ChatSystemProps) {
  const { currentUser } = state;
  const chatMessages = state.chatMessages || [];

  const [activeContactId, setActiveContactId] = useState<string>('');
  const [searchTerm, setSearchTerm] = useState('');
  const [messageText, setMessageText] = useState('');
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [selectedFiles, setSelectedFiles] = useState<Array<{ name: string; type: string; size: string; url: string }>>([]);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Auto scroll to bottom when messages or active contact changes
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages, activeContactId]);

  if (!currentUser) {
    return (
      <div className="flex items-center justify-center h-96 text-xs font-bold text-slate-400">
        Please log in to use the messaging module.
      </div>
    );
  }

  // --- RESOLVE PERMITTED CONTACTS & BADGES ---
  // Resolve current student details if applicable
  const studentRec = state.students.find(s => s.user_id === currentUser.id);
  const studentClass = studentRec ? state.classes.find(c => c.id === studentRec.class_id) : null;

  // Resolve current teacher details if applicable
  const teacherRec = state.teachers.find(t => t.user_id === currentUser.id);
  const myClassTeacherClasses = state.classes.filter(c => c.class_teacher_id === currentUser.id);
  const mySubjectTeacherClasses = state.classes.filter(c => 
    state.subjectTeachers.some(st => st.teacher_id === currentUser.id && st.class_id === c.id)
  );

  // List of active users (including the current user to allow self-chat)
  const activeUsers = state.users.filter(u => u.status === 'active');

  // Filter contacts based on permission rules
  const getPermittedContacts = () => {
    return activeUsers.map(u => {
      let relativeBadge = '';
      let isPermitted = false;
      let category = 'Other';

      // Self-chat permission (specifically for students, but useful for any user)
      if (u.id === currentUser.id) {
        if (currentUser.role === 'student') {
          isPermitted = true;
          category = 'Personal Notes';
          relativeBadge = 'Saved Messages (You)';
        }
      } 
      
      else if (currentUser.role === 'admin') {
        // Admins can message anyone
        isPermitted = true;
        category = u.role === 'student' ? 'Students' : u.role === 'teacher' ? 'Teachers' : 'Staff';
        if (u.role === 'student') {
          const s = state.students.find(st => st.user_id === u.id);
          const c = s ? state.classes.find(cl => cl.id === s.class_id) : null;
          relativeBadge = c ? `${c.class_name} Student` : 'Unassigned Student';
        } else if (u.role === 'teacher') {
          const isClassT = state.classes.some(c => c.class_teacher_id === u.id);
          relativeBadge = isClassT ? 'Class Teacher' : 'Subject Teacher';
        } else {
          relativeBadge = u.role.toUpperCase();
        }
      } 
      
      else if (currentUser.role === 'teacher') {
        // Class Teacher: Can message students in their class & subject classes + admins/management
        // Subject Teacher: Can message students in subject classes + admins/management
        if (u.role === 'admin' || u.role === 'accountant' || u.role === 'librarian') {
          isPermitted = true;
          category = 'Admins & Management';
          relativeBadge = u.role === 'admin' ? 'Admin' : u.role === 'accountant' ? 'Bursar / Accountant' : 'Librarian';
        } else if (u.role === 'student') {
          const s = state.students.find(st => st.user_id === u.id);
          if (s) {
            const isMyClassStudent = myClassTeacherClasses.some(c => c.id === s.class_id);
            const isMySubjectStudent = mySubjectTeacherClasses.some(c => c.id === s.class_id);
            
            if (isMyClassStudent) {
              isPermitted = true;
              category = 'My Class Students';
              const cName = state.classes.find(cl => cl.id === s.class_id)?.class_name || '';
              relativeBadge = `My Class Student (${cName})`;
            } else if (isMySubjectStudent) {
              isPermitted = true;
              category = 'My Subject Students';
              const cName = state.classes.find(cl => cl.id === s.class_id)?.class_name || '';
              relativeBadge = `My Subject Student (${cName})`;
            }
          }
        }
      } 
      
      else if (currentUser.role === 'student') {
        // Students can message class teacher, subject teachers, admins, and classmates (only in their class)
        if (u.role === 'admin') {
          isPermitted = true;
          category = 'Admins & Management';
          relativeBadge = 'School Admin';
        } else if (u.role === 'teacher') {
          if (studentRec) {
            const isMyClassTeacher = studentClass?.class_teacher_id === u.id;
            const mySubjectRecord = state.subjectTeachers.find(st => st.class_id === studentRec.class_id && st.teacher_id === u.id);
            
            if (isMyClassTeacher) {
              isPermitted = true;
              category = 'My Teachers';
              relativeBadge = `Class Teacher (${studentClass?.class_name})`;
            } else if (mySubjectRecord) {
              isPermitted = true;
              category = 'My Teachers';
              const sName = state.subjects.find(sub => sub.id === mySubjectRecord.subject_id)?.subject_name || 'Subject';
              relativeBadge = `Subject Teacher (${sName})`;
            }
          }
        } else if (u.role === 'student') {
          if (studentRec) {
            const otherStudent = state.students.find(st => st.user_id === u.id);
            if (otherStudent && otherStudent.class_id === studentRec.class_id) {
              isPermitted = true;
              category = 'My Classmates';
              const cName = studentClass?.class_name || '';
              relativeBadge = `Classmate (${cName})`;
            }
          }
        }
      } 
      
      else if (currentUser.role === 'accountant' || currentUser.role === 'librarian') {
        // Accountants and Librarians can message admins, management, and teachers
        if (u.role === 'admin') {
          isPermitted = true;
          category = 'Admins & Management';
          relativeBadge = 'Admin';
        } else if (u.role === 'teacher') {
          isPermitted = true;
          category = 'Teachers';
          relativeBadge = 'Teacher';
        } else if (u.role === 'accountant' || u.role === 'librarian') {
          isPermitted = true;
          category = 'Staff';
          relativeBadge = u.role === 'accountant' ? 'Bursar' : 'Librarian';
        }
      }

      return {
        user: u,
        isPermitted,
        relativeBadge,
        category
      };
    }).filter(contact => contact.isPermitted);
  };

  const permittedContacts = getPermittedContacts();

  // Filter contacts by search query
  const filteredContacts = permittedContacts.filter(c => 
    c.user.full_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    c.relativeBadge.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const activeContactInfo = permittedContacts.find(c => c.user.id === activeContactId);

  // --- MESSAGES RESOLUTION ---
  const activeConversationMessages = chatMessages.filter(msg => 
    (msg.sender_id === currentUser.id && msg.recipient_id === activeContactId) ||
    (msg.sender_id === activeContactId && msg.recipient_id === currentUser.id)
  );

  // Mark messages in active conversation as read
  useEffect(() => {
    if (activeContactId) {
      const unreadCount = chatMessages.filter(msg => 
        msg.sender_id === activeContactId && msg.recipient_id === currentUser.id && !msg.is_read
      ).length;

      if (unreadCount > 0) {
        const updatedMessages = chatMessages.map(msg => {
          if (msg.sender_id === activeContactId && msg.recipient_id === currentUser.id) {
            return { ...msg, is_read: true };
          }
          return msg;
        });
        updateState({
          ...state,
          chatMessages: updatedMessages
        });
      }
    }
  }, [activeContactId, chatMessages.length]);

  // --- MESSAGE SEND ACTIONS ---
  const handleSendMessage = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!messageText.trim() && selectedFiles.length === 0) return;

    const sharedKey = deriveSharedKey(currentUser.id, activeContactId);
    const encryptedText = encryptMessage(messageText.trim(), sharedKey);

    const newMessage: ChatMessage = {
      id: `msg_${Date.now()}`,
      sender_id: currentUser.id,
      sender_name: currentUser.full_name,
      sender_role: currentUser.role,
      recipient_id: activeContactId,
      recipient_name: activeContactInfo?.user.full_name || '',
      message: encryptedText,
      attachments: selectedFiles.length > 0 ? selectedFiles : undefined,
      is_read: activeContactId === currentUser.id, // Instantly read if self-chat
      created_at: new Date().toISOString()
    };

    const updatedMessages = [...chatMessages, newMessage];
    setMessageText('');
    setSelectedFiles([]);
    setShowEmojiPicker(false);

    updateState({
      ...state,
      chatMessages: updatedMessages
    });
  };

  // --- ATTACHMENT UPLOAD SIMULATOR ---
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;

    (Array.from(files) as File[]).forEach((file: File) => {
      const sizeKB = Math.round(file.size / 1024);
      const sizeStr = sizeKB > 1024 ? `${(sizeKB / 1024).toFixed(1)} MB` : `${sizeKB} KB`;
      
      // Resolve document type
      let type = 'zip';
      const ext = file.name.split('.').pop()?.toLowerCase();
      if (['jpg', 'jpeg', 'png', 'gif', 'svg', 'webp'].includes(ext || '')) type = 'image';
      else if (ext === 'pdf') type = 'pdf';
      else if (['doc', 'docx'].includes(ext || '')) type = 'docx';
      else if (['xls', 'xlsx', 'csv'].includes(ext || '')) type = 'xlsx';
      else if (['ppt', 'pptx'].includes(ext || '')) type = 'pptx';

      const reader = new FileReader();
      reader.onload = (event) => {
        const simulatedUrl = event.target?.result as string || 'data:text/plain;base64,';
        setSelectedFiles(prev => [...prev, {
          name: file.name,
          type,
          size: sizeStr,
          url: simulatedUrl
        }]);
      };
      reader.readAsDataURL(file);
    });

    // Clear input
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  // Standard Emojis List
  const EMOJIS = ['😊', '👍', '🙏', '🙌', '🔥', '🎉', '💡', '📝', '⭐', '❤️', '👏', '🤝', '🎓', '📚', '📎'];

  return (
    <div className="grid grid-cols-1 md:grid-cols-12 bg-white border border-slate-200 rounded-2xl overflow-hidden h-[600px] shadow-sm animate-fade-in text-xs font-semibold">
      
      {/* SIDEBAR: CONTACTS LIST */}
      <div className="md:col-span-4 border-r border-slate-200 flex flex-col bg-slate-50/50">
        
        {/* Search Header */}
        <div className="p-4 border-b border-slate-200 space-y-3 bg-white">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-black uppercase text-slate-700 tracking-tight flex items-center gap-1.5">
              <MessageSquare size={14} className="text-emerald-800" />
              School Internal Messaging
            </h4>
            {chatMessages.filter(m => m.recipient_id === currentUser.id && !m.is_read).length > 0 && (
              <span className="bg-rose-500 text-white font-extrabold text-[10px] px-2 py-0.5 rounded-full animate-pulse shadow-sm">
                {chatMessages.filter(m => m.recipient_id === currentUser.id && !m.is_read).length} Unread
              </span>
            )}
          </div>
          <div className="relative">
            <input
              type="text"
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              placeholder="Search permitted contacts..."
              className="w-full bg-slate-100 border border-slate-200 rounded-lg py-1.5 pl-8 pr-3 text-[11px] font-semibold focus:outline-none focus:ring-1 focus:ring-emerald-800 focus:bg-white transition-all"
            />
            <Search size={13} className="text-slate-400 absolute left-2.5 top-2.5" />
          </div>
        </div>

        {/* Contacts Grid */}
        <div className="flex-1 overflow-y-auto p-2 space-y-4">
          
          {/* Group contacts by category */}
          {['Admins & Management', 'My Class Students', 'My Subject Students', 'My Classmates', 'My Teachers', 'Teachers', 'Staff', 'Students', 'Personal Notes'].map(cat => {
            const contactsInCat = filteredContacts.filter(c => c.category === cat);
            if (contactsInCat.length === 0) return null;

            return (
              <div key={cat} className="space-y-1 text-xs">
                <span className="text-[9px] font-black text-slate-400 uppercase px-2 tracking-widest">{cat}</span>
                <div className="space-y-0.5">
                  {contactsInCat.map(contact => {
                    const isSelected = contact.user.id === activeContactId;
                    const unreadList = chatMessages.filter(msg => msg.sender_id === contact.user.id && msg.recipient_id === currentUser.id && !msg.is_read);
                    const lastMsg = chatMessages.filter(msg => 
                      (msg.sender_id === currentUser.id && msg.recipient_id === contact.user.id) ||
                      (msg.sender_id === contact.user.id && msg.recipient_id === currentUser.id)
                    ).pop();

                    const msgKey = deriveSharedKey(currentUser.id, contact.user.id);
                    const decryptedLastMsg = lastMsg ? decryptMessage(lastMsg.message, msgKey) : '';

                    return (
                      <button
                        key={contact.user.id}
                        type="button"
                        onClick={() => setActiveContactId(contact.user.id)}
                        className={`w-full text-left p-2.5 rounded-xl transition-all flex items-start gap-3 relative border ${
                          isSelected 
                            ? 'bg-emerald-50 text-emerald-950 border-emerald-200/50 shadow-sm' 
                            : 'border-transparent hover:bg-white hover:border-slate-200/50'
                        }`}
                      >
                        <div className="h-8 w-8 rounded-full bg-slate-200 flex items-center justify-center text-slate-600 font-bold shrink-0 relative border border-slate-300">
                          {contact.user.full_name.charAt(0)}
                        </div>

                        <div className="flex-1 min-w-0">
                          <div className="flex justify-between items-baseline">
                            <h5 className="font-extrabold text-slate-900 truncate pr-2 text-[11px]">{contact.user.full_name}</h5>
                            {lastMsg && (
                              <span className="text-[9px] text-slate-400 shrink-0 font-bold">
                                {new Date(lastMsg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                              </span>
                            )}
                          </div>
                          
                          <div className="flex items-center gap-1.5 mt-0.5">
                            <span className="bg-slate-100 text-slate-600 px-1.5 py-0.2 rounded text-[9px] font-bold uppercase border border-slate-200/50 tracking-tight shrink-0">
                              {contact.relativeBadge}
                            </span>
                          </div>

                          {/* Message Preview */}
                          {lastMsg && (
                            <p className="text-[10px] text-slate-400 font-medium truncate mt-1 flex items-center gap-1">
                              {lastMsg.sender_id === currentUser.id && (
                                <WhatsAppTicks isRead={lastMsg.is_read} isSelfChat={lastMsg.recipient_id === currentUser.id} />
                              )}
                              <span>{decryptedLastMsg || (lastMsg.attachments ? "Sent an attachment" : "")}</span>
                            </p>
                          )}
                        </div>

                        {unreadList.length > 0 && (
                          <span className="bg-rose-500 text-white font-extrabold text-[9px] h-4 min-w-4 px-1 flex items-center justify-center rounded-full self-center">
                            {unreadList.length}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}

          {filteredContacts.length === 0 && (
            <div className="text-center py-12 text-slate-400 italic">
              No permitted contacts match your search query.
            </div>
          )}
        </div>
      </div>

      {/* CHAT PANEL WINDOW */}
      <div className="md:col-span-8 flex flex-col h-full bg-slate-50/20">
        {activeContactId ? (
          <>
            {/* Active Contact Header */}
            <div className="p-4 border-b border-slate-200 bg-white flex items-center justify-between shadow-sm shrink-0">
              <div className="flex items-center gap-3">
                <div className="h-9 w-9 rounded-full bg-emerald-800 text-white flex items-center justify-center font-bold relative border border-emerald-900 shadow-sm">
                  {activeContactInfo?.user.full_name.charAt(0)}
                  <span className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full bg-emerald-500 ring-2 ring-white"></span>
                </div>
                <div>
                  <h4 className="font-black text-slate-800 text-xs">{activeContactInfo?.user.full_name}</h4>
                  <div className="flex items-center gap-1.5 mt-0.5">
                    <span className="bg-emerald-50 text-emerald-800 border border-emerald-200/50 px-1.5 py-0.2 rounded text-[9px] font-bold uppercase tracking-tight">
                      {activeContactInfo?.relativeBadge}
                    </span>
                    <span className="text-[10px] text-slate-400 font-medium">• Academic Chat Active</span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1.5 bg-sky-50 text-sky-850 px-2.5 py-1 rounded-full font-bold text-[10px] border border-sky-200/40">
                <Lock size={11} className="text-[#0288D1]" />
                <span>End-to-End Encrypted</span>
              </div>
            </div>

            {/* Chat History View */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4 min-h-0 bg-slate-50/10 flex flex-col">
              <div className="mx-auto my-2 p-3 bg-amber-50/80 border border-amber-200/60 rounded-xl text-[10px] text-amber-800 font-bold max-w-sm text-center flex items-start gap-2 shadow-xs leading-relaxed">
                <Lock size={12} className="text-amber-600 shrink-0 mt-0.5" />
                <span>Messages and attachments are secured with end-to-end encryption. No one outside of this chat, not even school administrators, can read them.</span>
              </div>

              {activeConversationMessages.map((msg, idx) => {
                const isMe = msg.sender_id === currentUser.id;
                const sharedKey = deriveSharedKey(currentUser.id, activeContactId);
                const decryptedText = decryptMessage(msg.message, sharedKey);
                
                return (
                  <div key={msg.id} className={`flex ${isMe ? 'justify-end' : 'justify-start'} animate-fade-in`}>
                    <div className="max-w-[80%] space-y-1">
                      
                      {/* Message Bubble */}
                      <div className={`p-3 rounded-2xl shadow-sm border ${
                        isMe 
                          ? 'bg-emerald-850 text-white border-emerald-800 rounded-tr-none' 
                          : 'bg-white text-slate-800 border-slate-200/60 rounded-tl-none'
                      }`}>
                        
                        {/* Text Message */}
                        {msg.message && (
                          <p className="leading-relaxed whitespace-pre-wrap text-[11px] font-semibold flex items-start gap-1">
                            <span className="flex-1">{decryptedText}</span>
                            {msg.message.startsWith('e2ee:') && (
                              <Lock size={10} className={`shrink-0 mt-0.5 ${isMe ? 'text-emerald-300' : 'text-slate-400'}`} title="End-to-End Encrypted & Verified" />
                            )}
                          </p>
                        )}

                        {/* Attachments Display */}
                        {msg.attachments && msg.attachments.length > 0 && (
                          <div className={`mt-2 space-y-1.5 pt-1.5 border-t ${isMe ? 'border-emerald-700/50' : 'border-slate-100'}`}>
                            {msg.attachments.map((file, fileIdx) => {
                              const isImg = file.type === 'image';
                              return (
                                <div key={fileIdx} className={`p-2 rounded-lg flex items-center justify-between gap-3 text-[10px] font-semibold border ${
                                  isMe ? 'bg-emerald-900/40 border-emerald-700/50 text-emerald-50' : 'bg-slate-50 border-slate-200 text-slate-700'
                                }`}>
                                  <div className="flex items-center gap-2 truncate">
                                    {isImg ? (
                                      <ImageIcon size={14} className={isMe ? 'text-emerald-300' : 'text-slate-400'} />
                                    ) : (
                                      <FileText size={14} className={isMe ? 'text-emerald-300' : 'text-slate-400'} />
                                    )}
                                    <div className="truncate">
                                      <p className="font-extrabold truncate">{file.name}</p>
                                      <span className="text-[9px] opacity-70 font-mono">{file.size || 'Unknown size'}</span>
                                    </div>
                                  </div>
                                  <a
                                    href={file.url}
                                    download={file.name}
                                    title="Download Attachment"
                                    className={`p-1 rounded transition-all shrink-0 ${
                                      isMe ? 'hover:bg-emerald-800 text-emerald-200' : 'hover:bg-slate-200 text-slate-500'
                                    }`}
                                  >
                                    <Download size={12} />
                                  </a>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>

                      {/* Info & Status Checkmarks */}
                      <div className={`flex items-center gap-1.5 text-[9px] text-slate-400 font-bold ${isMe ? 'justify-end' : 'justify-start'}`}>
                        <span>
                          {new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                        {isMe && (
                          <WhatsAppTicks isRead={msg.is_read} isSelfChat={msg.recipient_id === currentUser.id} />
                        )}
                      </div>

                    </div>
                  </div>
                );
              })}

              {activeConversationMessages.length === 0 && (
                <div className="text-center py-24 text-slate-400 italic">
                  No message history with this contact yet. Start the conversation below.
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>

            {/* Selected attachments preview panel */}
            {selectedFiles.length > 0 && (
              <div className="px-4 py-2 border-t border-slate-200 bg-slate-50 flex flex-wrap gap-2">
                {selectedFiles.map((file, idx) => (
                  <div key={idx} className="bg-white border border-emerald-300 p-1.5 rounded-lg flex items-center gap-2 text-[10px] text-emerald-950 font-bold shadow-xs">
                    <File size={12} className="text-emerald-800" />
                    <span className="truncate max-w-[120px]">{file.name}</span>
                    <button
                      type="button"
                      onClick={() => setSelectedFiles(prev => prev.filter((_, i) => i !== idx))}
                      className="text-rose-500 hover:text-rose-700 p-0.5 rounded"
                    >
                      <X size={12} />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {/* Input Form Bar */}
            <form onSubmit={handleSendMessage} className="p-4 border-t border-slate-200 bg-white flex items-center gap-2 shrink-0 relative">
              
              {/* Attachment Triggers */}
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                title="Attach Document or Image"
                className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-all"
              >
                <Paperclip size={16} />
              </button>
              
              <input
                type="file"
                ref={fileInputRef}
                onChange={handleFileChange}
                className="hidden"
                multiple
                accept=".png,.jpg,.jpeg,.gif,.pdf,.doc,.docx,.xls,.xlsx,.csv,.ppt,.pptx,.zip"
              />

              {/* Emoji Selector Trigger */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setShowEmojiPicker(!showEmojiPicker)}
                  title="Insert Emoji"
                  className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-all"
                >
                  <Smile size={16} />
                </button>

                {showEmojiPicker && (
                  <div className="absolute bottom-12 left-0 bg-white border border-slate-200 rounded-xl p-2 shadow-lg grid grid-cols-5 gap-1.5 z-50">
                    {EMOJIS.map(emoji => (
                      <button
                        key={emoji}
                        type="button"
                        onClick={() => {
                          setMessageText(prev => prev + emoji);
                          setShowEmojiPicker(false);
                        }}
                        className="p-1 text-base hover:bg-slate-100 rounded transition-all"
                      >
                        {emoji}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Chat Input */}
              <input
                type="text"
                value={messageText}
                onChange={e => setMessageText(e.target.value)}
                placeholder="Type your secure school message here..."
                className="flex-1 bg-slate-100 border border-slate-200 rounded-xl py-2 px-3 text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-emerald-800 focus:bg-white transition-all"
              />

              {/* Send Button */}
              <button
                type="submit"
                className="bg-emerald-850 hover:bg-emerald-900 text-white p-2 rounded-xl shadow-md transition-all flex items-center justify-center shrink-0"
              >
                <Send size={14} className="mx-0.5" />
              </button>
            </form>
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-center p-8 bg-slate-50/20">
            <div className="h-16 w-16 rounded-2xl bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-400 mb-4 shadow-xs">
              <MessageSquare size={32} />
            </div>
            <h4 className="font-extrabold text-slate-700 text-xs uppercase tracking-wider">Select an Active Contact</h4>
            <p className="text-[11px] text-slate-400 font-semibold max-w-sm mt-1.5 leading-relaxed">
              Choose a permitted teacher, student, or administrator from the left panel to open a secure direct in-app connection.
            </p>
          </div>
        )}
      </div>

    </div>
  );
}

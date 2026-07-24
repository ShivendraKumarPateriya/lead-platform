import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Plus, ArrowRight, UserPlus, MessageSquare, Mail, Phone, Calendar, Clock, Globe } from 'lucide-react';
import { formatDistanceToNow, format } from 'date-fns';
import toast from 'react-hot-toast';
import { useLead, useUpdateLead, useNotes, useCreateNote, useActivity, useUsers } from '../api/hooks';
import { useAuth } from '../context/AuthContext';
import StatusBadge from '../components/StatusBadge';
import LoadingSpinner from '../components/LoadingSpinner';

export default function LeadDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isAdmin } = useAuth();
  
  const [noteContent, setNoteContent] = useState('');

  const { data: lead, isLoading: leadLoading } = useLead(id);
  const { mutateAsync: updateLead } = useUpdateLead();
  const { data: notes, isLoading: notesLoading } = useNotes(id);
  const { mutateAsync: createNote, isPending: isCreatingNote } = useCreateNote();
  const { data: activities, isLoading: activityLoading } = useActivity(id);
  const { data: users } = useUsers();

  const handleStatusChange = async (e) => {
    try {
      await updateLead({ id, data: { status: e.target.value } });
      toast.success('Status updated');
    } catch (err) {
      toast.error('Failed to update status');
    }
  };

  const handleAssignChange = async (e) => {
    try {
      await updateLead({ id, data: { assigned_to: e.target.value || null } });
      toast.success('Assignment updated');
    } catch (err) {
      toast.error('Failed to update assignment');
    }
  };

  const handleAddNote = async (e) => {
    e.preventDefault();
    if (!noteContent.trim()) return;
    try {
      await createNote({ leadId: id, data: { body: noteContent } });
      setNoteContent('');
      toast.success('Note added');
    } catch (err) {
      toast.error('Failed to add note');
    }
  };

  if (leadLoading) return <div className="p-10"><LoadingSpinner /></div>;
  if (!lead) return <div className="p-10 text-center text-gray-500">Lead not found</div>;

  const assignedUser = users?.find(u => u.id === lead.assigned_to);

  const getActivityIcon = (type) => {
    switch(type) {
      case 'created': return <Plus className="w-4 h-4 text-emerald-600" />;
      case 'status_changed': return <ArrowRight className="w-4 h-4 text-blue-600" />;
      case 'assigned': return <UserPlus className="w-4 h-4 text-purple-600" />;
      case 'note_added': return <MessageSquare className="w-4 h-4 text-indigo-600" />;
      default: return <Clock className="w-4 h-4 text-gray-600" />;
    }
  };

  const getActivityColor = (type) => {
    switch(type) {
      case 'created': return 'bg-emerald-100 border-emerald-200';
      case 'status_changed': return 'bg-blue-100 border-blue-200';
      case 'assigned': return 'bg-purple-100 border-purple-200';
      case 'note_added': return 'bg-indigo-100 border-indigo-200';
      default: return 'bg-gray-100 border-gray-200';
    }
  };

  return (
    <div className="p-6 max-w-6xl mx-auto animate-in fade-in duration-300">
      {/* Back button */}
      <button 
        onClick={() => navigate('/leads')}
        className="flex items-center text-gray-500 hover:text-indigo-600 mb-6 transition-colors font-medium text-sm"
      >
        <ArrowLeft className="w-4 h-4 mr-1" />
        Back to leads
      </button>

      {/* Header */}
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 mb-6 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 mb-1">{lead.name}</h1>
          <p className="text-lg text-gray-500">{lead.company || 'No Company'}</p>
        </div>
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2 bg-gray-50 px-3 py-1.5 rounded-lg border border-gray-100">
            <div className="w-8 h-8 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-700 font-bold text-sm">
              {assignedUser ? assignedUser.name.charAt(0).toUpperCase() : '?'}
            </div>
            <span className="text-sm font-medium text-gray-700">
              {assignedUser ? assignedUser.name : 'Unassigned'}
            </span>
          </div>
          <StatusBadge status={lead.status} />
        </div>
      </div>

      <div className="flex flex-col lg:flex-row gap-6 mb-8">
        {/* Left Column - Notes */}
        <div className="w-full lg:w-2/3 space-y-6">
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
            <div className="flex items-center mb-4">
              <h2 className="text-xl font-bold text-gray-900 flex items-center">
                <MessageSquare className="w-5 h-5 mr-2 text-indigo-500" />
                Notes
              </h2>
              <span className="ml-3 bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full text-xs font-semibold">
                {notes?.length || 0}
              </span>
            </div>

            <form onSubmit={handleAddNote} className="mb-8">
              <textarea
                rows="3"
                placeholder="Write a note..."
                value={noteContent}
                onChange={(e) => setNoteContent(e.target.value)}
                className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none resize-none transition-shadow mb-3"
              ></textarea>
              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={isCreatingNote || !noteContent.trim()}
                  className="bg-indigo-600 hover:bg-indigo-700 text-white px-5 py-2 rounded-lg font-medium transition-colors disabled:opacity-50"
                >
                  {isCreatingNote ? 'Adding...' : 'Add Note'}
                </button>
              </div>
            </form>

            <div className="space-y-6">
              {notesLoading ? <LoadingSpinner /> : notes?.length === 0 ? (
                <p className="text-gray-500 text-center py-4">No notes yet.</p>
              ) : (
                notes?.map(note => (
                  <div key={note.id} className="group">
                    <div className="flex justify-between items-baseline mb-2">
                      <span className="font-semibold text-gray-900">{note.author_name || 'User'}</span>
                      <span className="text-xs text-gray-400 font-mono">
                        {formatDistanceToNow(new Date(note.created_at), { addSuffix: true })}
                      </span>
                    </div>
                    <p className="text-gray-700 whitespace-pre-wrap bg-gray-50 p-4 rounded-xl border border-gray-100">{note.content}</p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Right Column - Info & Actions */}
        <div className="w-full lg:w-1/3 space-y-6">
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
            <h2 className="text-xl font-bold text-gray-900 mb-6">Details</h2>
            
            <div className="space-y-4 mb-8">
              <div className="flex items-start">
                <Mail className="w-5 h-5 text-gray-400 mr-3 mt-0.5" />
                <div>
                  <p className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-0.5">Email</p>
                  <a href={`mailto:${lead.email}`} className="text-indigo-600 hover:underline">{lead.email}</a>
                </div>
              </div>
              
              <div className="flex items-start">
                <Phone className="w-5 h-5 text-gray-400 mr-3 mt-0.5" />
                <div>
                  <p className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-0.5">Phone</p>
                  <p className="text-gray-900">{lead.phone || '-'}</p>
                </div>
              </div>

              <div className="flex items-start">
                <Globe className="w-5 h-5 text-gray-400 mr-3 mt-0.5" />
                <div>
                  <p className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-0.5">Source</p>
                  <p className="text-gray-900 capitalize">{lead.source}</p>
                </div>
              </div>

              <div className="flex items-start">
                <Calendar className="w-5 h-5 text-gray-400 mr-3 mt-0.5" />
                <div>
                  <p className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-0.5">Created</p>
                  <p className="text-gray-900 font-mono text-sm">{format(new Date(lead.created_at), 'MMM d, yyyy HH:mm')}</p>
                </div>
              </div>
            </div>

            <div className="pt-6 border-t border-gray-100 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Change Status</label>
                <select 
                  value={lead.status}
                  onChange={handleStatusChange}
                  className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none text-sm font-medium text-gray-700"
                >
                  <option value="new">New</option>
                  <option value="contacted">Contacted</option>
                  <option value="qualified">Qualified</option>
                  <option value="proposal">Proposal</option>
                  <option value="won">Won</option>
                  <option value="lost">Lost</option>
                </select>
              </div>

              {isAdmin && users && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">Assign To</label>
                  <select 
                    value={lead.assigned_to || ''}
                    onChange={handleAssignChange}
                    className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none text-sm font-medium text-gray-700"
                  >
                    <option value="">Unassigned</option>
                    {users.map(u => (
                      <option key={u.id} value={u.id}>{u.name}</option>
                    ))}
                  </select>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Activity Trail */}
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
        <h2 className="text-xl font-bold text-gray-900 mb-6">Activity Trail</h2>
        
        {activityLoading ? <LoadingSpinner /> : activities?.length === 0 ? (
          <p className="text-gray-500">No activity yet.</p>
        ) : (
          <div className="relative border-l border-gray-200 ml-4 space-y-8 pb-4">
            {activities?.map((activity, idx) => (
              <div key={activity.id} className="relative pl-8">
                <div className={`absolute -left-3.5 top-1 w-7 h-7 rounded-full border-2 flex items-center justify-center ${getActivityColor(activity.type)}`}>
                  {getActivityIcon(activity.type)}
                </div>
                <div className="bg-gray-50 rounded-xl p-4 border border-gray-100">
                  <p className="text-sm text-gray-900 font-medium mb-1">{activity.description}</p>
                  <p className="text-xs text-gray-400 font-mono">
                    {formatDistanceToNow(new Date(activity.created_at), { addSuffix: true })}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

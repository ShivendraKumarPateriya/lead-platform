import React, { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { DragDropContext, Droppable, Draggable } from '@hello-pangea/dnd';
import { formatDistanceToNow } from 'date-fns';
import { BarChart3, Sparkles, Trophy, TrendingUp, MoreVertical } from 'lucide-react';
import toast from 'react-hot-toast';
import { useLeads, useUpdateLead } from '../api/hooks';
import { useAuth } from '../context/AuthContext';
import StatCard from '../components/StatCard';
import LoadingSpinner from '../components/LoadingSpinner';

const COLUMNS = [
  { id: 'new', title: 'New', color: 'border-blue-500', dot: 'bg-blue-500' },
  { id: 'contacted', title: 'Contacted', color: 'border-yellow-500', dot: 'bg-yellow-500' },
  { id: 'qualified', title: 'Qualified', color: 'border-indigo-500', dot: 'bg-indigo-500' },
  { id: 'proposal', title: 'Proposal', color: 'border-purple-500', dot: 'bg-purple-500' },
  { id: 'won', title: 'Won', color: 'border-green-500', dot: 'bg-green-500' },
  { id: 'lost', title: 'Lost', color: 'border-red-500', dot: 'bg-red-500' },
];

export default function Dashboard() {
  const { user, isAdmin } = useAuth();
  const navigate = useNavigate();
  const { data: leadsData, isLoading } = useLeads({ size: 1000 }); // fetch large amount for kanban
  const { mutateAsync: updateLead } = useUpdateLead();

  const leads = leadsData?.items || [];

  // Filter leads based on role if needed (though backend might handle this)
  const viewableLeads = isAdmin ? leads : leads.filter(l => l.assigned_to === user?.id);

  const columnsData = useMemo(() => {
    const cols = {
      new: [], contacted: [], qualified: [], proposal: [], won: [], lost: []
    };
    viewableLeads.forEach(lead => {
      if (cols[lead.status]) {
        cols[lead.status].push(lead);
      }
    });
    return cols;
  }, [viewableLeads]);

  // Calculate stats
  const totalLeads = viewableLeads.length;
  const newToday = viewableLeads.filter(l => {
    const d = new Date(l.created_at);
    const today = new Date();
    return d.getDate() === today.getDate() && d.getMonth() === today.getMonth() && d.getFullYear() === today.getFullYear();
  }).length;
  const wonThisMonth = viewableLeads.filter(l => {
    const d = new Date(l.created_at); // or updated_at
    const today = new Date();
    return l.status === 'won' && d.getMonth() === today.getMonth() && d.getFullYear() === today.getFullYear();
  }).length;
  const conversionRate = totalLeads ? Math.round((viewableLeads.filter(l => l.status === 'won').length / totalLeads) * 100) : 0;

  const onDragEnd = async (result) => {
    const { source, destination, draggableId } = result;

    if (!destination) return;
    if (source.droppableId === destination.droppableId) return;

    const newStatus = destination.droppableId;
    
    // Optimistic update in UI is handled by React Query's cache update or by local state.
    // Here we'll just call the mutation and rely on react-query invalidation.
    // For a real prod app, useMutation's onMutate is better for true optimistic.

    try {
      await updateLead({ id: draggableId, data: { status: newStatus } });
      toast.success(`Lead moved to ${newStatus}`);
    } catch (err) {
      toast.error('Failed to update lead status');
    }
  };

  if (isLoading) {
    return <LoadingSpinner />;
  }

  return (
    <div className="p-6 max-w-[1600px] mx-auto animate-in fade-in duration-300">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
        <p className="text-gray-500 text-sm">Welcome back, {user?.full_name}</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-10">
        <StatCard icon={<BarChart3 className="w-6 h-6 text-indigo-600" />} label="Total Leads" value={totalLeads} />
        <StatCard icon={<Sparkles className="w-6 h-6 text-blue-500" />} label="New Today" value={newToday} />
        <StatCard icon={<Trophy className="w-6 h-6 text-green-500" />} label="Won This Month" value={wonThisMonth} />
        <StatCard icon={<TrendingUp className="w-6 h-6 text-purple-500" />} label="Conversion Rate" value={`${conversionRate}%`} />
      </div>

      {/* Kanban Board */}
      <div className="overflow-x-auto pb-4">
        <DragDropContext onDragEnd={onDragEnd}>
          <div className="flex space-x-6 min-w-max">
            {COLUMNS.map(col => (
              <div key={col.id} className="w-80 flex flex-col bg-gray-50/40 border border-gray-100/80 rounded-2xl overflow-hidden">
                <div className="p-4 flex items-center justify-between border-b border-gray-100 bg-white/60 backdrop-blur-sm">
                  <div className="flex items-center space-x-2.5">
                    <div className={`w-2.5 h-2.5 rounded-full ring-4 ${col.dot.replace('bg-', 'ring-').replace('-500', '-500/10')} ${col.dot}`}></div>
                    <h3 className="font-bold text-gray-700 text-sm tracking-wide capitalize">{col.title}</h3>
                  </div>
                  <span className="bg-gray-100 text-gray-500 text-[10px] font-bold px-2 py-0.5 rounded-md">
                    {columnsData[col.id]?.length || 0}
                  </span>
                </div>

                <Droppable droppableId={col.id}>
                  {(provided, snapshot) => (
                    <div
                      ref={provided.innerRef}
                      {...provided.droppableProps}
                      className={`flex-1 p-3 min-h-[500px] transition-colors ${snapshot.isDraggingOver ? 'bg-indigo-50/50' : ''}`}
                    >
                      {columnsData[col.id]?.map((lead, index) => (
                        <Draggable key={lead.id} draggableId={String(lead.id)} index={index}>
                          {(provided, snapshot) => (
                            <div
                              ref={provided.innerRef}
                              {...provided.draggableProps}
                              {...provided.dragHandleProps}
                              onClick={() => navigate(`/leads/${lead.id}`)}
                              className={`bg-white rounded-xl p-4 mb-3 border-l-4 ${col.color} border-y border-r border-gray-100 cursor-pointer transition-all duration-200 hover:-translate-y-0.5
                                 ${snapshot.isDragging ? 'shadow-lg ring-2 ring-indigo-500/20 scale-[1.03] rotate-1 z-50' : 'shadow-[0_2px_8px_rgba(0,0,0,0.02)] hover:shadow-[0_8px_16px_rgba(0,0,0,0.04)]'}`}
                            >
                              <div className="flex justify-between items-start gap-2 mb-1.5">
                                <h4 className="font-semibold text-gray-800 text-sm leading-tight hover:text-indigo-600 transition-colors line-clamp-1">{lead.name}</h4>
                                {lead.source && (
                                  <span className="text-[8px] font-bold bg-gray-100/80 text-gray-500 px-1.5 py-0.5 rounded-full uppercase tracking-wider shrink-0">
                                    {lead.source}
                                  </span>
                                )}
                              </div>
                              <p className="text-gray-500 text-xs mb-4 font-medium line-clamp-1">{lead.company || 'Individual Client'}</p>
                              
                              <div className="flex items-center justify-between pt-2.5 border-t border-gray-50 mt-auto">
                                <div className="flex items-center gap-1.5">
                                  {lead.assigned_user ? (
                                    <div className="flex items-center gap-1 bg-indigo-50/50 border border-indigo-100/40 px-2 py-0.5 rounded-md text-[10px] text-indigo-700 font-semibold max-w-[120px]">
                                      <div className="w-4 h-4 rounded-full bg-indigo-500 text-white flex items-center justify-center text-[8px] font-bold uppercase shrink-0">
                                        {lead.assigned_user.full_name.charAt(0)}
                                      </div>
                                      <span className="truncate">{lead.assigned_user.full_name.split(' ')[0]}</span>
                                    </div>
                                  ) : (
                                    <span className="text-[9px] font-medium bg-amber-50 text-amber-700 border border-amber-100/50 px-1.5 py-0.5 rounded-md shrink-0">Unassigned</span>
                                  )}
                                </div>
                                <span className="text-[9px] text-gray-400 font-mono tracking-tight shrink-0">
                                  {lead.created_at ? formatDistanceToNow(new Date(lead.created_at), { addSuffix: true }) : ''}
                                </span>
                              </div>
                            </div>
                          )}
                        </Draggable>
                      ))}
                      {provided.placeholder}
                    </div>
                  )}
                </Droppable>
              </div>
            ))}
          </div>
        </DragDropContext>
      </div>
    </div>
  );
}

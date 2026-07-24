import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { leadsAPI, notesAPI, activityAPI, usersAPI } from './client';

export const useLeads = (params) => {
  return useQuery({
    queryKey: ['leads', params],
    queryFn: async () => {
      const res = await leadsAPI.list(params);
      return res.data;
    }
  });
};

export const useLead = (id) => {
  return useQuery({
    queryKey: ['lead', id],
    queryFn: async () => {
      const res = await leadsAPI.get(id);
      return res.data;
    },
    enabled: !!id
  });
};

export const useUpdateLead = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }) => leadsAPI.update(id, data),
    onSuccess: (res, { id }) => {
      queryClient.invalidateQueries(['leads']);
      queryClient.invalidateQueries(['lead', id]);
    }
  });
};

export const useDeleteLead = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id) => leadsAPI.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries(['leads']);
    }
  });
};

export const useCaptureLead = () => {
  return useMutation({
    mutationFn: (data) => leadsAPI.capture(data)
  });
};

export const useNotes = (leadId) => {
  return useQuery({
    queryKey: ['notes', leadId],
    queryFn: async () => {
      const res = await notesAPI.list(leadId);
      return res.data;
    },
    enabled: !!leadId
  });
};

export const useCreateNote = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ leadId, data }) => notesAPI.create(leadId, data),
    onSuccess: (res, { leadId }) => {
      queryClient.invalidateQueries(['notes', leadId]);
    }
  });
};

export const useActivity = (leadId) => {
  return useQuery({
    queryKey: ['activity', leadId],
    queryFn: async () => {
      const res = await activityAPI.list(leadId);
      return res.data;
    },
    enabled: !!leadId
  });
};

export const useUsers = () => {
  return useQuery({
    queryKey: ['users'],
    queryFn: async () => {
      const res = await usersAPI.list();
      return res.data;
    }
  });
};

export const useUpdateUser = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }) => usersAPI.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries(['users']);
    }
  });
};

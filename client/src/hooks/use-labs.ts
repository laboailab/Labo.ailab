import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, buildUrl } from "@shared/routes";
import { useToast } from "@/components/ui/use-toast";

// Explicitly define the insert type locally if import fails or as fallback
type InsertLab = {
  title: string;
  description?: string;
  status: "draft" | "running" | "completed";
  configuration: any;
  results?: any;
};

export function useLabs() {
  return useQuery({
    queryKey: [api.labs.list.path],
    queryFn: async () => {
      const res = await fetch(api.labs.list.path, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch labs");
      return api.labs.list.responses[200].parse(await res.json());
    },
  });
}

export function useLab(id: number) {
  return useQuery({
    queryKey: [api.labs.get.path, id],
    queryFn: async () => {
      const url = buildUrl(api.labs.get.path, { id });
      const res = await fetch(url, { credentials: "include" });
      if (res.status === 404) return null;
      if (!res.ok) throw new Error("Failed to fetch lab");
      return api.labs.get.responses[200].parse(await res.json());
    },
    enabled: !!id,
  });
}

export function useCreateLab() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (data: InsertLab) => {
      const res = await fetch(api.labs.create.path, {
        method: api.labs.create.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
        credentials: "include",
      });
      
      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.message || "Failed to create lab");
      }
      return api.labs.create.responses[201].parse(await res.json());
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.labs.list.path] });
      toast({
        title: "Lab Created",
        description: "New experiment environment initialized.",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });
}

export function useUpdateLab() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async ({ id, ...updates }: { id: number } & Partial<InsertLab>) => {
      const url = buildUrl(api.labs.update.path, { id });
      const res = await fetch(url, {
        method: api.labs.update.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updates),
        credentials: "include",
      });

      if (!res.ok) throw new Error("Failed to update lab");
      return api.labs.update.responses[200].parse(await res.json());
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: [api.labs.list.path] });
      queryClient.invalidateQueries({ queryKey: [api.labs.get.path, data.id] });
      toast({
        title: "Lab Updated",
        description: "Experiment configuration saved.",
      });
    },
  });
}

export function useDeleteLab() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (id: number) => {
      const url = buildUrl(api.labs.delete.path, { id });
      const res = await fetch(url, { 
        method: api.labs.delete.method, 
        credentials: "include" 
      });
      if (!res.ok) throw new Error("Failed to delete lab");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.labs.list.path] });
      toast({
        title: "Lab Deleted",
        description: "Experiment data removed from archives.",
      });
    },
  });
}

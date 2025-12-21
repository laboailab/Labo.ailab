import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, buildUrl } from "@shared/routes";
import { useToast } from "@/components/ui/use-toast";

type InsertProtocol = {
  title: string;
  description?: string;
  steps: any[];
  equipment: any[];
  isPublic: boolean;
  forkedFromId?: number;
};

export function useProtocols() {
  return useQuery({
    queryKey: [api.protocols.list.path],
    queryFn: async () => {
      const res = await fetch(api.protocols.list.path, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch protocols");
      return api.protocols.list.responses[200].parse(await res.json());
    },
  });
}

export function useProtocol(id: number) {
  return useQuery({
    queryKey: [api.protocols.get.path, id],
    queryFn: async () => {
      const url = buildUrl(api.protocols.get.path, { id });
      const res = await fetch(url, { credentials: "include" });
      if (res.status === 404) return null;
      if (!res.ok) throw new Error("Failed to fetch protocol");
      return api.protocols.get.responses[200].parse(await res.json());
    },
    enabled: !!id,
  });
}

export function useCreateProtocol() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (data: InsertProtocol) => {
      const res = await fetch(api.protocols.create.path, {
        method: api.protocols.create.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
        credentials: "include",
      });
      
      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.message || "Failed to create protocol");
      }
      return api.protocols.create.responses[201].parse(await res.json());
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.protocols.list.path] });
      toast({
        title: "Protocol Created",
        description: "New experimental procedure registered.",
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

export function useUpdateProtocol() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async ({ id, ...updates }: { id: number } & Partial<InsertProtocol>) => {
      const url = buildUrl(api.protocols.update.path, { id });
      const res = await fetch(url, {
        method: api.protocols.update.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updates),
        credentials: "include",
      });

      if (!res.ok) throw new Error("Failed to update protocol");
      return api.protocols.update.responses[200].parse(await res.json());
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: [api.protocols.list.path] });
      queryClient.invalidateQueries({ queryKey: [api.protocols.get.path, data.id] });
      toast({
        title: "Protocol Updated",
        description: "Procedure modifications saved.",
      });
    },
  });
}

export function useDeleteProtocol() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (id: number) => {
      const url = buildUrl(api.protocols.delete.path, { id });
      const res = await fetch(url, { 
        method: api.protocols.delete.method, 
        credentials: "include" 
      });
      if (!res.ok) throw new Error("Failed to delete protocol");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.protocols.list.path] });
      toast({
        title: "Protocol Deleted",
        description: "Procedure removed from system.",
      });
    },
  });
}

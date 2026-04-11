import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';

// Helpers converting snake_case <=> camelCase for frontend-backend compatibility
function toCamel(s: string) {
  return s.replace(/([-_][a-z])/ig, ($1) => {
    return $1.toUpperCase()
      .replace('-', '')
      .replace('_', '');
  });
}

function isObject(o: any) {
  return o === Object(o) && !Array.isArray(o) && typeof o !== 'function';
}

export function keysToCamel(o: any): any {
  if (isObject(o)) {
    const n: Record<string, any> = {};
    Object.keys(o).forEach((k) => {
      n[toCamel(k)] = keysToCamel(o[k]);
    });
    return n;
  } else if (Array.isArray(o)) {
    return o.map((i) => keysToCamel(i));
  }
  return o;
}

function toSnake(s: string) {
  return s.replace(/[A-Z]/g, letter => `_${letter.toLowerCase()}`);
}

export function keysToSnake(o: any): any {
  if (isObject(o)) {
    const n: Record<string, any> = {};
    Object.keys(o).forEach((k) => {
      n[toSnake(k)] = keysToSnake(o[k]);
    });
    return n;
  } else if (Array.isArray(o)) {
    return o.map((i) => keysToSnake(i));
  }
  return o;
}

export interface RealtimeOptions {
  branchId?: string;
  orderBy?: { column: string; ascending?: boolean };
}

export function useSupabaseRealtime<T extends { id?: string }>(
  tableName: string,
  options?: RealtimeOptions
) {
  const [data, setData] = useState<T[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    let isMounted = true;
    const fetchInitialData = async () => {
      setLoading(true);
      try {
        let query = supabase.from(tableName).select('*');
        if (options?.branchId) {
          query = query.eq('branch_id', options.branchId);
        }
        if (options?.orderBy) {
          query = query.order(options.orderBy.column, { ascending: options.orderBy.ascending ?? true });
        }
        
        const { data: qData, error: qError } = await query;
        if (qError) throw qError;
        
        if (isMounted) {
          setData(keysToCamel(qData) as T[]);
        }
      } catch (err: any) {
        if (isMounted) setError(err);
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    fetchInitialData();

    const channel = supabase.channel(`public:${tableName}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: tableName },
        (payload) => {
          if (!isMounted) return;
          if (options?.branchId) {
            // Check if the inserted/updated row belongs to the current branchId matching RLS
            // Alternatively if it's delete payload.old won't have branch_id unless replica identity set
            // For now, if branch_id is present it must match.
            const changedRowBranch = (payload.new as any)?.branch_id || (payload.old as any)?.branch_id;
            if (changedRowBranch && changedRowBranch !== options.branchId) return;
          }

          if (payload.eventType === 'INSERT') {
            setData((prev) => [...prev, keysToCamel(payload.new) as T]);
          } else if (payload.eventType === 'UPDATE') {
            setData((prev) => prev.map(item => item.id === payload.new.id ? (keysToCamel(payload.new) as T) : item));
          } else if (payload.eventType === 'DELETE') {
            setData((prev) => prev.filter(item => item.id !== payload.old.id));
          }
        }
      )
      .subscribe();

    return () => {
      isMounted = false;
      supabase.removeChannel(channel);
    };
  }, [tableName, options?.branchId]);

  const addRecord = async (record: Partial<T>) => {
    const snakeRecord = keysToSnake(record);
    const { data: newRecord, error: iErr } = await supabase.from(tableName).insert(snakeRecord).select().single();
    if (iErr) throw iErr;
    return Object.assign({}, record, { id: newRecord.id }) as T; 
  };

  const updateRecord = async (id: string, updates: Partial<T>) => {
    const snakeUpdates = keysToSnake(updates);
    const { error: uErr } = await supabase.from(tableName).update(snakeUpdates).eq('id', id);
    if (uErr) throw uErr;
  };

  const deleteRecord = async (id: string) => {
    const { error: dErr } = await supabase.from(tableName).delete().eq('id', id);
    if (dErr) throw dErr;
  };

  return { data, loading, error, addRecord, updateRecord, deleteRecord };
}

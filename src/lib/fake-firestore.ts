// A LocalStorage backed mock of Firebase Firestore
const getStorage = () => JSON.parse(localStorage.getItem('fake-db') || '{"users":{}, "inventoryProducts":{}, "cashReports":{}, "shiftLogs":{}}');
const setStorage = (data: any) => localStorage.setItem('fake-db', JSON.stringify(data));

export const getFirestore = () => ({});

export const doc = (db: any, path: string, id?: string) => {
  if (!id && path.includes('/')) {
    const parts = path.split('/');
    return { path: parts[0], id: parts[1] };
  }
  return { path, id };
};

export const getDoc = async (dRef: any) => {
  const s = getStorage();
  const data = s[dRef.path]?.[dRef.id];
  return { exists: () => !!data, id: dRef.id, data: () => data };
};

export const getDocFromServer = getDoc;

export const setDoc = async (dRef: any, data: any) => {
  const s = getStorage();
  if (!s[dRef.path]) s[dRef.path] = {};
  s[dRef.path][dRef.id] = data;
  setStorage(s);
};

export const collection = (db: any, path: string) => ({ path });

export const addDoc = async (cRef: any, data: any) => {
  const s = getStorage();
  const id = Math.random().toString(36).substring(2, 10);
  if (!s[cRef.path]) s[cRef.path] = {};
  s[cRef.path][id] = data;
  setStorage(s);
  return { id };
};

export const updateDoc = async (dRef: any, data: any) => {
  const s = getStorage();
  if (s[dRef.path]?.[dRef.id]) {
     s[dRef.path][dRef.id] = { ...s[dRef.path][dRef.id], ...data };
     setStorage(s);
  }
};

export const query = (cRef: any, ...ops: any[]) => ({ path: cRef.path, ops });
export const where = (field: string, op: string, val: any) => ({ type: 'where', field, op, val });
export const orderBy = (field: string, direction: string) => ({ type: 'orderBy', field, direction });
export const limit = (max: number) => ({ type: 'limit', max });
export const serverTimestamp = () => new Date().toISOString();

export const getDocs = async (qRef: any) => {
  const s = getStorage();
  let docsObj = s[qRef.path] || {};
  let results = Object.keys(docsObj).map(id => ({ id, ...docsObj[id] }));
  
  if (qRef.ops) {
     qRef.ops.forEach((op: any) => {
        if (op.type === 'where') {
           results = results.filter((r: any) => {
              // Safely handle nested fields like obj.field
              const val = op.field.includes('.') 
                ? op.field.split('.').reduce((acc:any, part:any) => acc && acc[part], r)
                : r[op.field];

              if (op.op === '==') return val === op.val;
              if (op.op === '>=') return val >= op.val;
              if (op.op === '<=') return val <= op.val;
              if (op.op === '>') return val > op.val;
              if (op.op === '<') return val < op.val;
              if (op.op === 'in') return Array.isArray(op.val) && op.val.includes(val);
              return true;
           });
        }
        if (op.type === 'orderBy') {
           results.sort((a: any, b: any) => {
             const vA = a[op.field]; const vB = b[op.field];
             if (op.direction === 'desc') return vA < vB ? 1 : -1;
             return vA > vB ? 1 : -1;
           });
        }
        if (op.type === 'limit') {
           results = results.slice(0, op.max);
        }
     });
  }
  return { 
    docs: results.map((d:any) => ({ id: d.id, data: () => d })),
    empty: results.length === 0,
    size: results.length 
  };
};

export const getAuth = () => ({ 
  currentUser: JSON.parse(localStorage.getItem('fake-user') || 'null') 
});

export const onAuthStateChanged = (auth: any, cb: any) => {
  const userStr = localStorage.getItem('fake-user');
  if (userStr) {
    try {
      cb(JSON.parse(userStr));
    } catch {
      cb(null);
    }
  } else {
    cb(null);
  }
  return () => {};
};

export class GoogleAuthProvider {}

export const signInWithPopup = async () => {
  const mockUser = {
    uid: 'admin-1234',
    email: 'admin@tmg.com',
    displayName: 'Local Admin',
    photoURL: 'https://ui-avatars.com/api/?name=Local+Admin'
  };
  localStorage.setItem('fake-user', JSON.stringify(mockUser));
  // Need to trigger a state update. Quickest way is reload if context doesn't auto catch
  window.location.reload(); 
  return { user: mockUser };
};

export const signOut = async () => {
  localStorage.removeItem('fake-user');
  window.location.reload();
};

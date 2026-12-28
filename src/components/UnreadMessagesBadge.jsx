import React, { useState, useEffect } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { collection, query, where, onSnapshot } from 'firebase/firestore';
import { db, auth } from '../firebase';

export default function UnreadMessagesBadge({ user = null, isActive = false }) {
  const [authUid, setAuthUid] = useState(auth.currentUser?.uid || null);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    const unsubAuth = onAuthStateChanged(auth, (firebaseUser) => {
      setAuthUid(firebaseUser?.uid || null);
    });
    return () => unsubAuth();
  }, []);

  const currentUid = user?.uid || authUid;

  useEffect(() => {
    if (!currentUid) {
      setUnreadCount(0);
      return;
    }

    const q = query(
      collection(db, 'chats'),
      where('participants', 'array-contains', currentUid)
    );

    const unsub = onSnapshot(
      q,
      (snap) => {
        let count = 0;
        snap.docs.forEach((docSnap) => {
          const data = docSnap.data();
          if (data.lastSenderId && data.lastSenderId !== currentUid) {
            count += 1;
          }
        });
        setUnreadCount(count);
      },
      (err) => {
        console.error('Unread messages badge error:', err);
      }
    );

    return () => unsub();
  }, [currentUid]);

  if (unreadCount <= 0) return null;

  return (
    <span
      className={`inline-flex items-center justify-center min-w-[18px] h-[18px] px-1.5 rounded-full text-[10px] font-black leading-none ${
        isActive
          ? 'bg-white text-[#FF5A00]'
          : 'bg-[#FF5A00] text-white'
      }`}
      title={`${unreadCount} conversation${unreadCount === 1 ? '' : 's'} awaiting your reply`}
    >
      {unreadCount > 99 ? '99+' : unreadCount}
    </span>
  );
}
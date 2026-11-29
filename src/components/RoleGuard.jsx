import React from 'react';

export default function RoleGuard({ user, allowedRoles = [], children }) {
  // If no roles specified, just render children
  if (!allowedRoles.length) {
    return children;
  }

  // Check if user has required role (assuming user.role or user.isAdmin exists)
  const userRole = user?.role || (user?.isAdmin ? 'admin' : 'user');
  const hasAccess = allowedRoles.includes(userRole) || allowedRoles.includes('all');

  if (!hasAccess) {
    return (
      <div className="max-w-md mx-auto my-20 p-8 bg-[#16223F] border border-slate-800 rounded-2xl text-center text-white space-y-4 shadow-2xl">
        <div className="text-4xl">🚫</div>
        <h2 className="text-lg font-black uppercase tracking-tight text-red-400">Access Restricted</h2>
        <p className="text-xs text-slate-400 font-mono">
          You do not have the required clearance level to view this executive section.
        </p>
      </div>
    );
  }

  return children;
}
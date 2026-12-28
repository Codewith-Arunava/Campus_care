import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  GraduationCap,
  Lock,
  Mail,
  Moon,
  ShieldCheck,
  Sun,
  UserPlus,
  Wrench,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { DepartmentId, UserRole } from '../types';

const ROLE_CONFIG: Record<
  UserRole,
  {
    label: string;
    subtitle: string;
    icon: React.ComponentType<{ className?: string }>;
    demoEmail: string;
    demoIdLabel: string;
    demoHint: string;
  }
> = {
  student: {
    label: 'Student',
    subtitle: 'Raise complaints, track progress & verify repairs',
    icon: GraduationCap,
    demoEmail: 'aarav.sharma@campuscare.edu',
    demoIdLabel: 'Campus Email or Roll No',
    demoHint: 'Demo: aarav.sharma@campuscare.edu (or 22CS104) • password123',
  },
  staff: {
    label: 'Department Staff',
    subtitle: 'Accept assigned tasks, update work & upload proof',
    icon: Wrench,
    demoEmail: 'rajesh.kumar@campuscare.edu',
    demoIdLabel: 'Work Email or Employee ID',
    demoHint: 'Demo: rajesh.kumar@campuscare.edu (or EMP-2041) • password123',
  },
  admin: {
    label: 'Administration',
    subtitle: 'Review complaints, assign departments & monitor SLAs',
    icon: ShieldCheck,
    demoEmail: 'meera.nair@campuscare.edu',
    demoIdLabel: 'Official Admin Email',
    demoHint: 'Demo: meera.nair@campuscare.edu • password123',
  },
};

export const AuthPage: React.FC = () => {
  const { signIn, signUp, departments, theme, toggleTheme } = useApp();
  const navigate = useNavigate();

  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [role, setRole] = useState<UserRole>('student');
  const [error, setError] = useState('');

  // Shared fields
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');

  // Student fields
  const [rollNo, setRollNo] = useState('');
  const [academicDepartment, setAcademicDepartment] = useState('B.Tech Computer Science');
  const [semester, setSemester] = useState('6th Semester');
  const [hostelBlock, setHostelBlock] = useState('Boys Hostel 2');

  // Staff fields
  const [employeeId, setEmployeeId] = useState('');
  const [staffDeptId, setStaffDeptId] = useState<DepartmentId>('electrical');
  const [designation, setDesignation] = useState('');
  const [shift, setShift] = useState('Morning (8:00 AM – 4:00 PM)');

  // Admin fields
  const [adminOffice, setAdminOffice] = useState('Administration Block, Room 102');
  const [adminCode, setAdminCode] = useState('');

  const cfg = ROLE_CONFIG[role];

  const resetMessages = () => setError('');

  const handleRoleChange = (nextRole: UserRole) => {
    setRole(nextRole);
    setError('');
    setIdentifier('');
    setPassword('');
  };

  const handleSignIn = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const res = signIn(
      role,
      identifier,
      password,
      role === 'staff' ? staffDeptId : undefined
    );
    if (!res.ok) {
      setError(res.error ?? 'Unable to sign in.');
      return;
    }
    navigate(`/${role}`, { replace: true });
  };

  const handleQuickDemo = () => {
    setError('');
    const res = signIn(
      role,
      cfg.demoEmail,
      'password123',
      role === 'staff' ? 'electrical' : undefined
    );
    if (res.ok) {
      navigate(`/${role}`, { replace: true });
    }
  };

  const handleSignUp = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    if (role === 'admin' && adminCode.trim().toUpperCase() !== 'CAMPUS-ADMIN') {
      setError('Invalid Admin Access Code. Use "CAMPUS-ADMIN" for the prototype.');
      return;
    }

    const res = signUp({
      role,
      name,
      email,
      phone,
      password,
      rollNo: role === 'student' ? rollNo : undefined,
      academicDepartment: role === 'student' ? academicDepartment : undefined,
      semester: role === 'student' ? semester : undefined,
      hostelBlock: role === 'student' ? hostelBlock : undefined,
      employeeId: role === 'staff' ? employeeId : undefined,
      departmentId: role === 'staff' ? staffDeptId : undefined,
      designation:
        role === 'staff'
          ? designation || 'Department Technician'
          : role === 'admin'
          ? designation || 'Operations Administrator'
          : undefined,
      shift: role === 'staff' ? shift : undefined,
      office: role === 'admin' ? adminOffice : undefined,
    });

    if (!res.ok) {
      setError(res.error ?? 'Unable to create account.');
      return;
    }
    navigate(`/${role}`, { replace: true });
  };

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 dark:bg-slate-950">
      {/* Top Bar */}
      <header className="flex h-16 items-center justify-between border-b border-slate-200 bg-white px-4 sm:px-8 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-teal-600 text-white">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm font-bold text-navy-900 dark:text-white">Campus Care</p>
            <p className="text-[11px] font-medium text-teal-700 dark:text-teal-400">
              Digital Complaint &amp; Support Portal
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={toggleTheme}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
        >
          {theme === 'dark' ? (
            <>
              <Sun className="h-4 w-4 text-amber-400" />
              Light Mode
            </>
          ) : (
            <>
              <Moon className="h-4 w-4 text-navy-700" />
              Dark Mode
            </>
          )}
        </button>
      </header>

      {/* Main Auth Container */}
      <main className="mx-auto flex w-full max-w-5xl flex-1 items-center justify-center p-4 sm:p-8">
        <div className="grid w-full grid-cols-1 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-lg lg:grid-cols-5 dark:border-slate-800 dark:bg-slate-900">
          {/* Left Info Panel */}
          <div className="flex flex-col justify-between bg-gradient-to-br from-navy-900 to-navy-800 p-6 text-white lg:col-span-2 lg:p-8">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-500/20 px-3 py-1 text-xs font-semibold text-teal-300">
                Role-Based Access
              </span>
              <h1 className="mt-4 text-2xl font-bold tracking-tight">
                {mode === 'signin' ? 'Sign in to Campus Care' : 'Create your Campus Care account'}
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-slate-300">
                Select your campus role to access tailored dashboards, complaint workflows, and
                real-time updates.
              </p>

              <div className="mt-6 space-y-3">
                {(Object.keys(ROLE_CONFIG) as UserRole[]).map((r) => {
                  const Icon = ROLE_CONFIG[r].icon;
                  const active = role === r;
                  return (
                    <button
                      key={r}
                      type="button"
                      onClick={() => handleRoleChange(r)}
                      className={`flex w-full items-start gap-3 rounded-xl border p-3.5 text-left transition-colors ${
                        active
                          ? 'border-teal-400 bg-white/10 text-white'
                          : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
                      }`}
                    >
                      <div
                        className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                          active ? 'bg-teal-500 text-white' : 'bg-white/10 text-teal-300'
                        }`}
                      >
                        <Icon className="h-4 w-4" />
                      </div>
                      <div>
                        <p className="text-sm font-semibold">{ROLE_CONFIG[r].label}</p>
                        <p className="text-xs text-slate-300">{ROLE_CONFIG[r].subtitle}</p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="mt-8 border-t border-white/10 pt-4 text-xs text-slate-300">
              <p className="font-semibold text-teal-300">Transparent Resolution Workflow</p>
              <p className="mt-1">
                Student submits → Admin assigns → Staff resolves → Student verifies.
              </p>
            </div>
          </div>

          {/* Right Form Panel */}
          <div className="p-6 sm:p-8 lg:col-span-3">
            {/* Mode Switcher */}
            <div className="mb-6 flex items-center justify-between gap-3 border-b border-slate-200 pb-4 dark:border-slate-800">
              <div>
                <h2 className="text-lg font-bold text-navy-900 dark:text-white">
                  {cfg.label} {mode === 'signin' ? 'Sign In' : 'Sign Up'}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">{cfg.subtitle}</p>
              </div>
              <div className="flex rounded-lg border border-slate-200 bg-slate-50 p-1 dark:border-slate-700 dark:bg-slate-800">
                <button
                  type="button"
                  onClick={() => {
                    setMode('signin');
                    resetMessages();
                  }}
                  className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                    mode === 'signin'
                      ? 'bg-navy-900 text-white dark:bg-teal-600'
                      : 'text-slate-600 hover:text-navy-900 dark:text-slate-300'
                  }`}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode('signup');
                    resetMessages();
                  }}
                  className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                    mode === 'signup'
                      ? 'bg-navy-900 text-white dark:bg-teal-600'
                      : 'text-slate-600 hover:text-navy-900 dark:text-slate-300'
                  }`}
                >
                  Sign Up
                </button>
              </div>
            </div>

            {error && (
              <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-300">
                {error}
              </div>
            )}

            {mode === 'signin' ? (
              <form onSubmit={handleSignIn} className="space-y-4">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-500">
                    {cfg.demoIdLabel}
                  </label>
                  <div className="relative">
                    <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      value={identifier}
                      onChange={(e) => setIdentifier(e.target.value)}
                      placeholder={cfg.demoEmail}
                      className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-9 pr-3.5 text-sm text-slate-900 focus:border-teal-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                      required
                    />
                  </div>
                </div>

                {role === 'staff' && (
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Department
                    </label>
                    <select
                      value={staffDeptId}
                      onChange={(e) => setStaffDeptId(e.target.value as DepartmentId)}
                      className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-teal-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                    >
                      {departments.map((d) => (
                        <option key={d.id} value={d.id}>
                          {d.name}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div>
                  <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Password
                  </label>
                  <div className="relative">
                    <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter your password"
                      className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-9 pr-3.5 text-sm text-slate-900 focus:border-teal-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                      required
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-navy-900 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-navy-800 dark:bg-teal-600 dark:hover:bg-teal-700"
                >
                  Sign In as {cfg.label}
                  <ArrowRight className="h-4 w-4" />
                </button>

                <div className="rounded-xl border border-teal-200 bg-teal-50/70 p-3.5 dark:border-teal-800 dark:bg-teal-950/30">
                  <p className="text-xs font-medium text-navy-900 dark:text-slate-200">
                    {cfg.demoHint}
                  </p>
                  <button
                    type="button"
                    onClick={handleQuickDemo}
                    className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-teal-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-teal-700"
                  >
                    Quick Demo Sign-In ({cfg.label})
                  </button>
                </div>
              </form>
            ) : (
              <form onSubmit={handleSignUp} className="space-y-3.5">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-600">
                      Full Name <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="e.g., Riya Patel"
                      className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-teal-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                      required
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-600">
                      Phone Number <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+91 98765 00000"
                      className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-teal-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">
                    {role === 'student'
                      ? 'Campus Email'
                      : role === 'staff'
                      ? 'Work Email'
                      : 'Official Admin Email'}{' '}
                    <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@campuscare.edu"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-teal-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                    required
                  />
                </div>

                {/* Role-specific Sign Up fields */}
                {role === 'student' && (
                  <>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div>
                        <label className="mb-1 block text-xs font-semibold text-slate-600">
                          Roll Number <span className="text-rose-500">*</span>
                        </label>
                        <input
                          type="text"
                          value={rollNo}
                          onChange={(e) => setRollNo(e.target.value)}
                          placeholder="e.g., 23CS089"
                          className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-teal-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                          required
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-semibold text-slate-600">
                          Semester
                        </label>
                        <input
                          type="text"
                          value={semester}
                          onChange={(e) => setSemester(e.target.value)}
                          className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-teal-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div>
                        <label className="mb-1 block text-xs font-semibold text-slate-600">
                          Academic Department
                        </label>
                        <input
                          type="text"
                          value={academicDepartment}
                          onChange={(e) => setAcademicDepartment(e.target.value)}
                          className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-teal-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-semibold text-slate-600">
                          Hostel / Block
                        </label>
                        <input
                          type="text"
                          value={hostelBlock}
                          onChange={(e) => setHostelBlock(e.target.value)}
                          className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-teal-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                        />
                      </div>
                    </div>
                  </>
                )}

                {role === 'staff' && (
                  <>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div>
                        <label className="mb-1 block text-xs font-semibold text-slate-600">
                          Employee ID <span className="text-rose-500">*</span>
                        </label>
                        <input
                          type="text"
                          value={employeeId}
                          onChange={(e) => setEmployeeId(e.target.value)}
                          placeholder="e.g., EMP-2105"
                          className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-teal-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                          required
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-semibold text-slate-600">
                          Department <span className="text-rose-500">*</span>
                        </label>
                        <select
                          value={staffDeptId}
                          onChange={(e) => setStaffDeptId(e.target.value as DepartmentId)}
                          className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm focus:border-teal-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                        >
                          {departments.map((d) => (
                            <option key={d.id} value={d.id}>
                              {d.name}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div>
                        <label className="mb-1 block text-xs font-semibold text-slate-600">
                          Designation
                        </label>
                        <input
                          type="text"
                          value={designation}
                          onChange={(e) => setDesignation(e.target.value)}
                          placeholder="e.g., Technician"
                          className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-teal-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-semibold text-slate-600">
                          Shift
                        </label>
                        <input
                          type="text"
                          value={shift}
                          onChange={(e) => setShift(e.target.value)}
                          className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-teal-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                        />
                      </div>
                    </div>
                  </>
                )}

                {role === 'admin' && (
                  <>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div>
                        <label className="mb-1 block text-xs font-semibold text-slate-600">
                          Designation
                        </label>
                        <input
                          type="text"
                          value={designation}
                          onChange={(e) => setDesignation(e.target.value)}
                          placeholder="e.g., Assistant Dean"
                          className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-teal-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-semibold text-slate-600">
                          Office Location
                        </label>
                        <input
                          type="text"
                          value={adminOffice}
                          onChange={(e) => setAdminOffice(e.target.value)}
                          className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-teal-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-600">
                        Admin Access Code <span className="text-rose-500">*</span>{' '}
                        <span className="font-normal text-slate-400">(Use: CAMPUS-ADMIN)</span>
                      </label>
                      <input
                        type="text"
                        value={adminCode}
                        onChange={(e) => setAdminCode(e.target.value)}
                        placeholder="CAMPUS-ADMIN"
                        className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-teal-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                        required
                      />
                    </div>
                  </>
                )}

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">
                    Password <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimum 6 characters"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-teal-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                    required
                  />
                </div>

                <button
                  type="submit"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-teal-700"
                >
                  <UserPlus className="h-4 w-4" />
                  Create {cfg.label} Account
                </button>
              </form>
            )}
          </div>
        </div>
      </main>
    </div>
  );
};

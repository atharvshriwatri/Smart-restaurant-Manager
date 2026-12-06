import React, { useState } from 'react';
import { Edit3, Plus, Trash2, Users, X } from 'lucide-react';
import { useDemo } from '../context/DemoContext';
import { ShiftStatus, StaffMember, StaffRole } from '../types/restaurant';

const ROLES: StaffRole[] = [
  'Manager',
  'Receptionist',
  'Senior Waiter',
  'Waiter',
  'Head Chef',
  'Sous Chef',
];

const ACCENTS = ['#EA6A50', '#3D6B7D', '#4F772D', '#B45309', '#7C5846', '#6D597A'];

export function StaffView() {
  const { state, addStaff, updateStaff, deleteStaff, cycleStaffShift, pushToast } = useDemo();

  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<StaffMember | null>(null);
  const [name, setName] = useState('');
  const [role, setRole] = useState<StaffRole>('Waiter');
  const [shiftStatus, setShiftStatus] = useState<ShiftStatus>('on-duty');
  const [shiftTime, setShiftTime] = useState('12:00 PM – 10:00 PM');
  const [assignedZone, setAssignedZone] = useState('Main Hall');
  const [phone, setPhone] = useState('+91 98450 ');

  const openNew = () => {
    setEditing(null);
    setName('');
    setRole('Waiter');
    setShiftStatus('on-duty');
    setShiftTime('12:00 PM – 10:00 PM');
    setAssignedZone('Main Hall');
    setPhone('+91 98450 ');
    setShowModal(true);
  };

  const openEdit = (member: StaffMember) => {
    setEditing(member);
    setName(member.name);
    setRole(member.role);
    setShiftStatus(member.shiftStatus);
    setShiftTime(member.shiftTime);
    setAssignedZone(member.assignedZone);
    setPhone(member.phone);
    setShowModal(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    if (editing) {
      updateStaff(editing.id, {
        name: name.trim(),
        role,
        shiftStatus,
        shiftTime: shiftTime.trim(),
        assignedZone: assignedZone.trim(),
        phone: phone.trim(),
      });
      pushToast('Staff record updated', name.trim());
    } else {
      addStaff({
        name: name.trim(),
        role,
        shiftStatus,
        shiftTime: shiftTime.trim(),
        assignedZone: assignedZone.trim(),
        phone: phone.trim(),
        accentColor: ACCENTS[state.staff.length % ACCENTS.length],
      });
    }
    setShowModal(false);
  };

  const onDutyCount = state.staff.filter((s) => s.shiftStatus === 'on-duty').length;
  const onBreakCount = state.staff.filter((s) => s.shiftStatus === 'on-break').length;
  const offShiftCount = state.staff.filter((s) => s.shiftStatus === 'off-shift').length;

  return (
    <div className="space-y-6">
      {/* Header Strip */}
      <div className="bg-white border border-[#E8E2D8] rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-4 text-xs text-[#57534E]">
          <span className="inline-flex items-center gap-1.5 font-semibold text-[#1C1917]">
            <Users className="w-4 h-4 text-[#EA6A50]" />
            {state.staff.length} Team Members
          </span>
          <span className="tabular-nums">
            <strong className="text-[#15803D]">{onDutyCount}</strong> On Duty
          </span>
          <span className="tabular-nums">
            <strong className="text-[#B45309]">{onBreakCount}</strong> On Break
          </span>
          <span className="tabular-nums">
            <strong className="text-[#78716C]">{offShiftCount}</strong> Off Shift
          </span>
        </div>

        <button
          type="button"
          onClick={openNew}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#EA6A50] hover:bg-[#D8553B] text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
        >
          <Plus className="w-3.5 h-3.5" />
          Add Demo Staff
        </button>
      </div>

      {/* Staff Roster Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {state.staff.map((member) => (
          <div
            key={member.id}
            className="bg-white border border-[#E8E2D8] rounded-2xl p-5 flex flex-col justify-between gap-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className="w-11 h-11 rounded-xl text-white font-display font-bold text-sm flex items-center justify-center shrink-0"
                  style={{ backgroundColor: member.accentColor }}
                >
                  {member.avatarInitials}
                </div>
                <div className="min-w-0">
                  <h3 className="font-display text-sm font-bold text-[#1C1917] truncate">
                    {member.name}
                  </h3>
                  <div className="text-xs text-[#D8553B] font-medium">{member.role}</div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => cycleStaffShift(member.id)}
                title="Click to cycle shift status"
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold whitespace-nowrap cursor-pointer ${
                  member.shiftStatus === 'on-duty'
                    ? 'bg-[#ECFDF5] text-[#15803D]'
                    : member.shiftStatus === 'on-break'
                    ? 'bg-[#FFFBEB] text-[#B45309]'
                    : 'bg-[#F4F0EA] text-[#78716C]'
                }`}
              >
                {member.shiftStatus === 'on-duty'
                  ? 'On Duty'
                  : member.shiftStatus === 'on-break'
                  ? 'On Break'
                  : 'Off Shift'}
              </button>
            </div>

            <div className="space-y-1.5 text-xs text-[#57534E] pt-2 border-t border-[#F4F0EA]">
              <div className="flex justify-between">
                <span className="text-[#78716C]">Zone</span>
                <span className="font-medium text-[#1C1917]">{member.assignedZone}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#78716C]">Shift Window</span>
                <span className="font-mono text-[11px] tabular-nums">{member.shiftTime}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#78716C]">Phone (Demo)</span>
                <span className="font-mono text-[11px] tabular-nums">{member.phone}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#78716C]">Tickets Handled</span>
                <span className="font-mono font-semibold text-[#1C1917] tabular-nums">
                  {member.ordersServedToday}
                </span>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#E8E2D8]">
              <button
                type="button"
                onClick={() => openEdit(member)}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#E8E2D8] hover:border-[#EA6A50] text-xs font-medium text-[#1C1917] cursor-pointer"
              >
                <Edit3 className="w-3 h-3" />
                Edit Record
              </button>
              <button
                type="button"
                onClick={() => deleteStaff(member.id)}
                className="p-1.5 rounded-lg border border-[#E8E2D8] text-[#78716C] hover:text-[#DC2626] hover:border-[#DC2626] cursor-pointer"
                aria-label={`Remove ${member.name}`}
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Add / Edit Staff Modal */}
      {showModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleSave}
            className="bg-white border border-[#E8E2D8] rounded-2xl w-full max-w-md p-6 space-y-4 shadow-xl"
          >
            <div className="flex items-center justify-between border-b border-[#E8E2D8] pb-3">
              <h3 className="font-display text-base font-bold text-[#1C1917]">
                {editing ? `Edit ${editing.name}` : 'Add Demo Staff Record'}
              </h3>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="p-1.5 rounded-lg text-[#78716C] hover:text-[#1C1917]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-[#57534E] mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g., Arjun Rao"
                  className="w-full px-3 py-2 text-sm rounded-xl border border-[#E8E2D8] bg-[#FAF8F5]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#57534E] mb-1">Role</label>
                  <select
                    value={role}
                    onChange={(e) => setRole(e.target.value as StaffRole)}
                    className="w-full px-3 py-2 text-sm rounded-xl border border-[#E8E2D8] bg-[#FAF8F5]"
                  >
                    {ROLES.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#57534E] mb-1">
                    Shift Status
                  </label>
                  <select
                    value={shiftStatus}
                    onChange={(e) => setShiftStatus(e.target.value as ShiftStatus)}
                    className="w-full px-3 py-2 text-sm rounded-xl border border-[#E8E2D8] bg-[#FAF8F5]"
                  >
                    <option value="on-duty">On Duty</option>
                    <option value="on-break">On Break</option>
                    <option value="off-shift">Off Shift</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#57534E] mb-1">
                  Assigned Zone
                </label>
                <input
                  type="text"
                  value={assignedZone}
                  onChange={(e) => setAssignedZone(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-xl border border-[#E8E2D8] bg-[#FAF8F5]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#57534E] mb-1">
                    Shift Hours
                  </label>
                  <input
                    type="text"
                    value={shiftTime}
                    onChange={(e) => setShiftTime(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-[#E8E2D8] bg-[#FAF8F5]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#57534E] mb-1">Phone</label>
                  <input
                    type="text"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full px-3 py-2 text-xs font-mono rounded-xl border border-[#E8E2D8] bg-[#FAF8F5]"
                  />
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-[#E8E2D8]">
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="px-4 py-2 rounded-xl border border-[#E8E2D8] text-xs font-semibold text-[#57534E] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-[#EA6A50] hover:bg-[#D8553B] text-white text-xs font-semibold cursor-pointer"
              >
                {editing ? 'Save Changes' : 'Add Staff Member'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

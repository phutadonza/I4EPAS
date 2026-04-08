export default function StatCard({ icon: Icon, value, label, color = 'text-blue-600 bg-blue-50' }) {
  return (
    <div className="card-hover flex items-center gap-4">
      <div className={`p-3 rounded-xl ${color}`}>
        <Icon size={22} />
      </div>
      <div>
        <div className="text-2xl font-bold text-gray-800">{value}</div>
        <div className="text-xs text-gray-500">{label}</div>
      </div>
    </div>
  );
}

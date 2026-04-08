export default function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="card text-center py-12">
      {Icon && <Icon className="mx-auto text-gray-300 mb-4" size={48} />}
      <h3 className="text-gray-600 font-medium mb-1">{title}</h3>
      {description && <p className="text-gray-400 text-sm mb-4">{description}</p>}
      {action}
    </div>
  );
}

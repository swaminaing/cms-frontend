type Props = {
  title: string;
  message: string;
  onConfirm: () => void;
  onCancel: () => void;
};

export default function ConfirmModal({
  title,
  message,
  onConfirm,
  onCancel,
}: Props) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/40 backdrop-blur-sm"
        onClick={onCancel}
      />

      {/* Modal */}
      <div className="relative bg-white w-full max-w-md mx-4 rounded-2xl shadow-2xl p-6 animate-fadeIn">
        {/* Icon */}
        <div className="flex items-center justify-center mb-4">
          <div className="bg-red-100 text-red-600 p-3 rounded-full">⚠️</div>
        </div>

        {/* Title */}
        <h3 className="text-xl font-semibold text-gray-800 text-center mb-2">
          {title}
        </h3>

        {/* Message */}
        <p className="text-gray-600 text-center mb-6">{message}</p>

        {/* Actions */}
        <div className="flex justify-center gap-3">
          <button
            onClick={onCancel}
            className="px-5 py-2 rounded-lg border border-gray-300 text-gray-700 hover:bg-gray-100 transition"
          >
            Cancel
          </button>

          <button
            onClick={onConfirm}
            className="px-5 py-2 rounded-lg bg-red-600 text-white hover:bg-red-700 transition shadow-sm"
          >
            Remove
          </button>
        </div>
      </div>

      {/* Optional animation (add in your global CSS if needed) */}
      <style>
        {`
            .animate-fadeIn {
              animation: fadeIn 0.2s ease-out;
            }
            @keyframes fadeIn {
              from {
                opacity: 0;
                transform: translateY(10px) scale(0.98);
              }
              to {
                opacity: 1;
                transform: translateY(0) scale(1);
              }
            }
          `}
      </style>
    </div>
  );
}

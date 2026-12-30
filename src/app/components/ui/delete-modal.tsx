import React from "react";
import ReactDOM from "react-dom";
import clsx from "clsx";
import { motion, AnimatePresence } from "motion/react";

export interface DeleteModalProps {
  isOpen: boolean;
  toggle: () => void;
  title?: string;
  message?: string | React.ReactNode;
  confirmText?: string;
  cancelText?: string;
  confirmColor?: string;
  cancelColor?: string;
  isLoading?: boolean;
  onConfirm?: () => Promise<void> | void;
  widthClass?: string;
}

export const DeleteModal: React.FC<DeleteModalProps> = ({
  isOpen,
  toggle,
  title = "Delete",
  message = "Are you sure you want to delete?",
  confirmText = "Delete",
  cancelText = "Cancel",
  confirmColor = "bg-red-600 hover:bg-red-700 text-white shadow-sm shadow-red-200",
  cancelColor = "border border-[#e9ecef] dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-[#6c757d] dark:text-slate-400",
  isLoading = false,
  onConfirm,
  widthClass = "max-w-[450px]",
}) => {
  if (typeof document === "undefined") return null;

  return ReactDOM.createPortal(
    <AnimatePresence>
      {isOpen && (
        <motion.div
          className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/50 p-3 md:p-4 transform-gpu"
          onClick={isLoading ? undefined : toggle}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.15, ease: "linear" }}
        >
          <motion.div
            onClick={(e) => e.stopPropagation()}
            className={clsx(
              "bg-white dark:bg-slate-900 border border-[#e9ecef] dark:border-slate-800 rounded-2xl w-full overflow-hidden shadow-2xl text-[#212529] dark:text-slate-100 flex flex-col max-h-[90vh] transform-gpu will-change-transform",
              widthClass
            )}
            initial={{ opacity: 0, scale: 0.97, y: 6 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 0 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
          >
            {/* Modal Body / Content */}
            <div className="flex-1 overflow-y-auto p-6">
              <div className="p-2 space-y-4 text-start">
                <h3 className="text-lg font-semibold text-[#212529] dark:text-slate-100">
                  {title}
                </h3>
                <div className="text-sm font-normal text-[#212529] dark:text-slate-300 leading-relaxed">
                  {message}
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="flex items-center justify-end gap-3 p-6 pt-4 border-t border-[#e9ecef] dark:border-slate-800 shrink-0">
              <button
                type="button"
                onClick={toggle}
                disabled={isLoading}
                className={clsx(
                  "px-4 py-2.5 text-sm font-bold rounded-xl transition-colors cursor-pointer",
                  cancelColor
                )}
              >
                {cancelText}
              </button>

              <button
                type="button"
                onClick={onConfirm}
                disabled={isLoading}
                className={clsx(
                  "relative min-w-[120px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold transition-colors cursor-pointer",
                  confirmColor,
                  isLoading && "opacity-60 cursor-not-allowed"
                )}
              >
                <span className={clsx(isLoading && "invisible")}>{confirmText}</span>
                {isLoading && (
                  <span className="absolute inset-0 flex items-center justify-center">
                    <span className="button-bounce-loader text-white" />
                  </span>
                )}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
};

export default DeleteModal;

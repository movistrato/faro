"use client";

import { useSignIn, useAuth } from "@clerk/nextjs";
import { useState, useEffect } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowLeft, Mail, Key, ShieldCheck, Eye, EyeOff } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";

export default function ForgotPasswordPage() {
  const { isLoaded, signIn, setActive } = useSignIn();
  const { isSignedIn } = useAuth();
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [step, setStep] = useState(1); // 1: Email, 2: Code, 3: Password
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const router = useRouter();

  const t = useTranslations("Auth");

  interface ClerkError {
    errors?: Array<{
      code: string;
      message: string;
      meta?: { paramName?: string };
    }>;
  }

  // Helper to translate Clerk errors
  const translateError = (err: unknown) => {
    const errorObj = err as ClerkError;
    const error = errorObj.errors?.[0];
    if (!error) return t("error_unexpected");

    console.log("Clerk Error:", error.code, error.message);

    switch (error.code) {
      case "form_identifier_not_found":
        return t("error_account_not_found");
      case "form_password_pwned":
        return t("error_password_pwned");
      case "form_password_length_too_short":
        return t("error_password_length_too_short");
      case "verification_failed":
        return t("error_invalid_code_check_email");
      case "form_param_format_invalid":
        if (error.meta?.paramName === "code")
          return t("error_code_format_invalid");
        return t("error_invalid_format");
      case "form_param_nil":
        return t("error_fill_all_fields");
      case "session_exists":
        return t("error_session_exists");
      default:
        if (error.message.toLowerCase().includes("is invalid"))
          return t("error_invalid_code");
        return error.message;
    }
  };

  useEffect(() => {
    if (isLoaded && isSignedIn) {
      router.push("/learn");
    }
  }, [isLoaded, isSignedIn, router]);

  const handleRequestCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isLoaded || !signIn) return;

    setIsLoading(true);
    setError("");
    try {
      await signIn.create({
        strategy: "reset_password_email_code",
        identifier: email,
      });
      setStep(2);
    } catch (err) {
      setError(translateError(err));
    } finally {
      setIsLoading(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isLoaded || !signIn) return;

    setIsLoading(true);
    setError("");
    try {
      const result = await signIn.attemptFirstFactor({
        strategy: "reset_password_email_code",
        code,
        password,
      });

      if (result.status === "complete") {
        await setActive({ session: result.createdSessionId });
        router.push("/learn");
      }
    } catch (err) {
      const errorMsg = translateError(err);
      setError(errorMsg);

      // If code is invalid, send them back to step 2
      const errObj = err as ClerkError;
      if (
        errObj.errors?.[0]?.code === "verification_failed" ||
        errObj.errors?.[0]?.message.toLowerCase().includes("invalid")
      ) {
        setStep(2);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const formVariants = {
    initial: { opacity: 0 },
    animate: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1,
        delayChildren: 0.1,
      },
    },
    exit: { opacity: 0, scale: 0.95, transition: { duration: 0.2 } },
  };

  const itemVariants = {
    initial: { opacity: 0, y: 20 },
    animate: {
      opacity: 1,
      y: 0,
      transition: { type: "spring", stiffness: 260, damping: 20 },
    },
  };

  return (
    <div className="w-full max-w-[440px] relative select-none font-nunito">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ type: "spring", stiffness: 120, damping: 20 }}
        className="w-full bg-white dark:bg-slate-850 rounded-3xl p-6 sm:p-10 shadow-sm border-2 border-slate-200 dark:border-slate-700 relative z-10"
      >
        {/* Back Button */}
        <Button
          onClick={() => {
            if (step === 1) router.back();
            else setStep(step - 1);
            setError("");
          }}
          variant="ghost"
          className="absolute top-6 left-6 p-2 text-slate-400 hover:text-slate-600 dark:hover:text-white dark:hover:bg-slate-800 rounded-xl z-20 group h-auto"
        >
          <ArrowLeft
            size={22}
            className="group-hover:-translate-x-1 transition-transform"
          />
        </Button>

        <div className="w-full relative z-10 pt-4">
          <AnimatePresence mode="wait">
            {step === 1 && (
              <motion.div
                key="step1"
                variants={formVariants}
                initial="initial"
                animate="animate"
                exit="exit"
                className="space-y-6"
              >
                <motion.div
                  variants={itemVariants}
                  className="text-center space-y-2 pt-2"
                >
                  <div className="w-14 h-14 bg-sky-100 text-[#1cb0f6] rounded-2xl flex items-center justify-center mx-auto mb-3">
                    <Mail size={28} />
                  </div>
                  <h1 className="text-2xl sm:text-3xl font-black text-slate-800 dark:text-white tracking-normal">
                    {t("forgot_pwd_title")}
                  </h1>
                  <p className="text-slate-400 dark:text-slate-400 font-bold text-sm">
                    {t("forgot_pwd_email_desc")}
                  </p>
                </motion.div>

                <form onSubmit={handleRequestCode} className="space-y-4">
                  <motion.div variants={itemVariants} className="space-y-2">
                    <input
                      type="email"
                      placeholder={t("email_placeholder")}
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                      className="w-full h-13 px-5 bg-slate-100/80 dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-700 focus:bg-white dark:focus:bg-slate-900 focus:border-[#1cb0f6] rounded-2xl font-bold text-slate-800 dark:text-white text-base outline-none transition-all placeholder:text-slate-400 dark:placeholder:text-slate-500 placeholder:font-bold"
                    />
                  </motion.div>

                  <AnimatePresence>
                    {error && (
                      <motion.div
                        initial={{ opacity: 0, height: 0, scale: 0.95 }}
                        animate={{ opacity: 1, height: "auto", scale: 1 }}
                        exit={{ opacity: 0, height: 0, scale: 0.95 }}
                        className="overflow-hidden"
                      >
                        <div className="bg-rose-100 dark:bg-rose-500/10 border-2 border-rose-200 dark:border-rose-500/20 rounded-2xl p-4 flex items-center justify-center">
                          <p className="text-rose-500 dark:text-rose-400 text-sm font-black text-center">
                            {error}
                          </p>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  <motion.div variants={itemVariants}>
                    <Button
                      type="submit"
                      disabled={isLoading || !email}
                      variant="default"
                      className="w-full h-13 rounded-2xl mt-4 font-black uppercase tracking-widest text-sm"
                    >
                      {isLoading ? (
                        <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      ) : (
                        t("send_code_button")
                      )}
                    </Button>
                  </motion.div>
                </form>
              </motion.div>
            )}

            {step === 2 && (
              <motion.div
                key="step2"
                variants={formVariants}
                initial="initial"
                animate="animate"
                exit="exit"
                className="space-y-6"
              >
                <motion.div
                  variants={itemVariants}
                  className="text-center space-y-2 pt-2"
                >
                  <div className="w-14 h-14 bg-amber-100 text-amber-500 rounded-2xl flex items-center justify-center mx-auto mb-3">
                    <Key size={28} />
                  </div>
                  <h1 className="text-2xl sm:text-3xl font-black text-slate-800 dark:text-white tracking-normal">
                    {t("forgot_pwd_code_title")}
                  </h1>
                  <p className="text-slate-400 font-bold text-sm">
                    {t.rich("forgot_pwd_code_desc_rich", {
                      email: email,
                      highlight: (chunks: React.ReactNode) => (
                        <span className="text-[#1cb0f6] font-black">
                          {chunks}
                        </span>
                      ),
                    })}
                  </p>
                </motion.div>

                <div className="space-y-4">
                  <motion.div variants={itemVariants}>
                    <input
                      type="text"
                      placeholder="000000"
                      value={code}
                      onChange={(e) =>
                        setCode(e.target.value.replace(/\D/g, ""))
                      }
                      required
                      maxLength={6}
                      className="w-full h-18 text-center text-4xl tracking-[0.4em] font-black bg-slate-100/80 dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-700 rounded-2xl focus:bg-white dark:focus:bg-slate-900 focus:border-[#1cb0f6] outline-none transition-all text-slate-800 dark:text-white"
                    />
                  </motion.div>

                  <AnimatePresence>
                    {error && (
                      <motion.div
                        initial={{ opacity: 0, height: 0, scale: 0.95 }}
                        animate={{ opacity: 1, height: "auto", scale: 1 }}
                        exit={{ opacity: 0, height: 0, scale: 0.95 }}
                        className="overflow-hidden"
                      >
                        <div className="bg-rose-100 dark:bg-rose-500/10 border-2 border-rose-200 dark:border-rose-500/20 rounded-2xl p-4 flex items-center justify-center">
                          <p className="text-rose-500 dark:text-rose-400 text-sm font-black text-center">
                            {error}
                          </p>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  <motion.div variants={itemVariants}>
                    <Button
                      onClick={() => {
                        if (code.length === 6) {
                          setStep(3);
                          setError("");
                        }
                      }}
                      disabled={isLoading || code.length !== 6}
                      variant="default"
                      className="w-full h-13 rounded-2xl font-black uppercase tracking-widest text-sm"
                    >
                      {isLoading
                        ? t("verifying_button")
                        : t("verify_code_button")}
                    </Button>
                  </motion.div>

                  <motion.div variants={itemVariants}>
                    <p className="text-center text-sm font-bold text-slate-400 pt-1">
                      {t("resend_code_prompt")}{" "}
                      <Button
                        onClick={handleRequestCode}
                        variant="link"
                        className="text-[#1cb0f6] font-black uppercase tracking-wider text-xs p-0 h-auto"
                      >
                        {t("resend_code")}
                      </Button>
                    </p>
                  </motion.div>
                </div>
              </motion.div>
            )}

            {step === 3 && (
              <motion.div
                key="step3"
                variants={formVariants}
                initial="initial"
                animate="animate"
                exit="exit"
                className="space-y-6"
              >
                <motion.div
                  variants={itemVariants}
                  className="text-center space-y-2 pt-2"
                >
                  <div className="w-14 h-14 bg-green-100 text-[#58cc02] rounded-2xl flex items-center justify-center mx-auto mb-3">
                    <ShieldCheck size={28} />
                  </div>
                  <h1 className="text-2xl sm:text-3xl font-black text-slate-800 dark:text-white tracking-normal">
                    {t("forgot_pwd_new_title")}
                  </h1>
                  <p className="text-slate-400 font-bold text-sm">
                    {t("forgot_pwd_new_desc")}
                  </p>
                </motion.div>

                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    if (password !== confirmPassword) {
                      setError(t("password_mismatch"));
                      return;
                    }
                    handleResetPassword(e);
                  }}
                  className="space-y-4"
                >
                  <motion.div variants={itemVariants} className="space-y-3">
                    <div className="relative">
                      <input
                        type={showPassword ? "text" : "password"}
                        placeholder={t("password_placeholder")}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required
                        autoFocus
                        className="w-full h-13 px-5 bg-slate-100/80 dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-700 focus:bg-white dark:focus:bg-slate-900 focus:border-[#1cb0f6] rounded-2xl font-bold text-slate-800 dark:text-white text-base outline-none transition-all placeholder:text-slate-400 dark:placeholder:text-slate-500 placeholder:font-bold pr-14"
                      />
                      <Button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        variant="ghost"
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-white p-2 h-auto rounded-xl"
                      >
                        {showPassword ? (
                          <EyeOff size={20} />
                        ) : (
                          <Eye size={20} />
                        )}
                      </Button>
                    </div>

                    <input
                      type={showPassword ? "text" : "password"}
                      placeholder={t("confirm_password_label")}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      required
                      className="w-full h-13 px-5 bg-slate-100/80 dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-700 focus:bg-white dark:focus:bg-slate-900 focus:border-[#1cb0f6] rounded-2xl font-bold text-slate-800 dark:text-white text-base outline-none transition-all placeholder:text-slate-400 dark:placeholder:text-slate-500 placeholder:font-bold"
                    />
                  </motion.div>

                  <AnimatePresence>
                    {error && (
                      <motion.div
                        initial={{ opacity: 0, height: 0, scale: 0.95 }}
                        animate={{ opacity: 1, height: "auto", scale: 1 }}
                        exit={{ opacity: 0, height: 0, scale: 0.95 }}
                        className="overflow-hidden"
                      >
                        <div className="bg-rose-100 dark:bg-rose-500/10 border-2 border-rose-200 dark:border-rose-500/20 rounded-2xl p-4 flex items-center justify-center">
                          <p className="text-rose-500 dark:text-rose-400 text-sm font-black text-center">
                            {error}
                          </p>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  <motion.div variants={itemVariants}>
                    <Button
                      type="submit"
                      disabled={
                        isLoading || password.length < 8 || !confirmPassword
                      }
                      variant="default"
                      className="w-full h-13 rounded-2xl mt-4 font-black uppercase tracking-widest text-sm"
                    >
                      {isLoading ? (
                        <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      ) : (
                        t("reset_password_button")
                      )}
                    </Button>
                  </motion.div>
                </form>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </motion.div>
    </div>
  );
}

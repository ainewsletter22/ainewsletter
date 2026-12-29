import { useRef, useState, type ChangeEvent } from "react";
import type { BrandFormValues, BrandDomain } from "../../types/Types";
import { Btn } from "../Modalshells";

interface Props {
    initial: BrandFormValues;
    onCancel: () => void;
    onSave: (values: BrandFormValues) => void;
    saving?: boolean;
    saveLabel?: string;
    domains?: BrandDomain[];
    isEdit?: boolean;
}

function BrandIdentityForm({
    initial,
    onCancel,
    onSave,
    saving,
    saveLabel = "Save Changes",
    domains = [],
    isEdit = false,
}: Props) {
    const [values, setValues] = useState<BrandFormValues>(initial);
    const [preview, setPreview] = useState<string | undefined>(
        typeof initial.logo === "string" ? initial.logo : undefined,
    );
    const [emailValidation, setEmailValidation] = useState<"valid" | "invalid" | "none">("none");
    const fileRef = useRef<HTMLInputElement>(null);

    const set =
        (key: Exclude<keyof BrandFormValues, "logo">) =>
        (e: ChangeEvent<HTMLInputElement>) =>
            setValues((v) => ({ ...v, [key]: e.target.value }));

    // Email validation function - checks if email is valid and contains a verified domain
    const validateEmail = (email: string): "valid" | "invalid" | "none" => {
        if (!email) return "none";

        // Basic email format validation
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email)) return "invalid";

        // Extract domain from email
        const emailDomain = email.split('@')[1];
        if (!emailDomain) return "invalid";

        // Check if the domain matches any verified domain
        const verifiedDomains = domains.filter(d => d.status === "verified").map(d => d.name);
        const hasValidDomain = verifiedDomains.some(domain => emailDomain === domain || emailDomain.endsWith('.' + domain));

        return hasValidDomain ? "valid" : "invalid";
    };

    const handleEmailChange = (e: ChangeEvent<HTMLInputElement>) => {
        const email = e.target.value;
        setValues((v) => ({ ...v, fromEmail: email }));
        setEmailValidation(validateEmail(email));
    };

    const handleFile = (e: ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        const url = URL.createObjectURL(file);
        setPreview(url);
        setValues((v) => ({ ...v, logo: file }));
    };

  return (
    <div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Brand name</label>
          <input
            value={values.name}
            onChange={set("name")}
            className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Sender name</label>
          <input
            value={values.fromName}
            onChange={set("fromName")}
            className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">From email</label>
          <input
            value={values.fromEmail}
            onChange={handleEmailChange}
            className={`w-full rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 transition-all duration-300 ${
              emailValidation === "valid"
                ? "border-green-500 focus:ring-green-500"
                : emailValidation === "invalid"
                ? "border-red-500 focus:ring-red-500"
                : "border-gray-300 focus:ring-blue-500"
            }`}
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Reply to email</label>
          <input
            value={values.replyToEmail}
            onChange={set("replyToEmail")}
            className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
        {/* <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Resend API key</label>
          <input
            value={values.resendApiKey ?? ""}
            onChange={set("resendApiKey")}
            className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            placeholder="Optional: API key for resend service"
          />
        </div> */}
                {!isEdit && (
                    <>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">
                                Brand logo{" "}
                                <span className="text-gray-400 font-normal">
                                    (32 x 32 pixel, jpeg, jpg, gif or png format)
                                </span>
                            </label>
                            <input
                                ref={fileRef}
                                type="file"
                                accept="image/png,image/jpeg,image/gif"
                                className="hidden"
                                onChange={handleFile}
                            />
                            <button
                                type="button"
                                onClick={() => fileRef.current?.click()}
                                className="flex items-center gap-2 border border-gray-300 rounded-lg px-4 py-2.5 text-sm text-gray-600 hover:bg-gray-50 cursor-pointer"
                            >
                                Choose file
                            </button>
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">
                                Preview
                            </label>
                            <div className="w-16 h-16 rounded-lg border border-gray-200 bg-gray-50 flex items-center justify-center overflow-hidden">
                                {preview ? (
                                    <img
                                        src={preview}
                                        alt="Brand logo preview"
                                        className="w-full h-full object-cover"
                                    />
                                ) : (
                                    <span className="text-gray-300 text-2xl">🖼</span>
                                )}
                            </div>
                        </div>
                    </>
                )}
                {isEdit && preview && (
                    <div className="col-span-2">
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                            Current logo
                        </label>
                        <div className="w-16 h-16 rounded-lg border border-gray-200 bg-gray-50 flex items-center justify-center overflow-hidden">
                            <img
                                src={preview}
                                alt="Brand logo"
                                className="w-full h-full object-cover"
                            />
                        </div>
                        <p className="text-xs text-gray-400 mt-2">Logo cannot be changed after brand creation</p>
                    </div>
                )}
            </div>

            <div className="flex gap-3 mt-8 ">
                <Btn
                    className="cursor-pointer"
                    variant="outline"
                    onClick={onCancel}
                >
                    ✕ Cancel
                </Btn>
                <Btn
                    className="cursor-pointer"
                    onClick={() => onSave(values)}
                    disabled={saving}
                >
                    {saving ? "Saving..." : saveLabel}
                </Btn>
            </div>
        </div>
    );
}

export default BrandIdentityForm;

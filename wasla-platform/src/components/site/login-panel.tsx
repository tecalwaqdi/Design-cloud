"use client";
import { useRouter } from "next/navigation";
import { PhoneOtp } from "./phone-otp";
import { sendCustomerOtp, verifyCustomerOtp } from "@/app/(site)/actions";

export function CustomerLogin({ next }: { next: string }) {
  const router = useRouter();
  return (
    <PhoneOtp
      send={sendCustomerOtp}
      verify={verifyCustomerOtp}
      onVerified={() => {
        router.replace(next);
        router.refresh();
      }}
      cta="دخول"
    />
  );
}

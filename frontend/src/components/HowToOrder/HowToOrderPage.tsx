import React from "react";
import {
  CheckCircle2,
  CreditCard,
  ImagePlus,
  PackageCheck,
  Search,
  Truck,
} from "lucide-react";

const orderSteps = [
  {
    icon: <Search className="h-6 w-6 text-primary" />,
    number: "০১",
    title: "পছন্দের পণ্য খুঁজুন",
    description:
      "আমাদের ক্যাটাগরি বা সার্চ অপশন থেকে আপনার পছন্দের গিফটটি বেছে নিন। পণ্যের ছবি, দাম ও বিস্তারিত তথ্য দেখে নিন।",
  },
  {
    icon: <ImagePlus className="h-6 w-6 text-primary" />,
    number: "০২",
    title: "পণ্য কাস্টমাইজ করুন",
    description:
      "যে পণ্যগুলোতে কাস্টমাইজেশনের সুবিধা আছে, সেখানে আপনার ছবি, নাম বা প্রয়োজনীয় তথ্য দিন। পরিষ্কার ছবি আপলোড করলে ফলাফল আরও সুন্দর হবে।",
  },
  {
    icon: <PackageCheck className="h-6 w-6 text-primary" />,
    number: "০৩",
    title: "কার্টে যোগ করে অর্ডার করুন",
    description:
      "পছন্দের পণ্য কার্টে যোগ করুন এবং আপনার নাম, ফোন নম্বর ও সম্পূর্ণ ডেলিভারি ঠিকানা সঠিকভাবে পূরণ করুন।",
  },
  {
    icon: <CreditCard className="h-6 w-6 text-primary" />,
    number: "০৪",
    title: "পেমেন্ট পদ্ধতি বেছে নিন",
    description:
      "সারাদেশে ক্যাশ অন ডেলিভারি সুবিধা রয়েছে। এছাড়া বিকাশ, নগদ বা রকেটের মাধ্যমে অগ্রিম পেমেন্টও করতে পারবেন।",
  },
  {
    icon: <CheckCircle2 className="h-6 w-6 text-primary" />,
    number: "০৫",
    title: "অর্ডার নিশ্চিত করুন",
    description:
      "অর্ডার কনফার্ম করার পর আমাদের টিম প্রয়োজনে আপনার সাথে যোগাযোগ করে কাস্টমাইজেশনের তথ্য ও অর্ডারের বিবরণ নিশ্চিত করবে।",
  },
  {
    icon: <Truck className="h-6 w-6 text-primary" />,
    number: "০৬",
    title: "পণ্য গ্রহণ করুন",
    description:
      "সাধারণত ঢাকার ভেতরে ২–৩ কার্যদিবস এবং ঢাকার বাইরে ৩–৫ কার্যদিবসের মধ্যে আপনার অর্ডার পৌঁছে যাবে।",
  },
];

const HowToOrderPage = () => {
  return (
    <div className="min-h-screen bg-background px-4 py-12 text-foreground sm:px-6 lg:px-8">
      <div className="container mx-auto space-y-10">
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          {orderSteps.map((step) => (
            <div
              key={step.number}
              className="rounded-xl border border-border/70 bg-card p-6 shadow-sm transition-shadow hover:shadow-md"
            >
              <div className="flex items-start gap-4">
                <div className="shrink-0 rounded-lg bg-primary/10 p-2">
                  {step.icon}
                </div>
                <div className="space-y-2">
                  <p className="text-xs font-bold tracking-widest text-primary">
                    ধাপ {step.number}
                  </p>
                  <h2 className="text-xl font-semibold text-foreground">
                    {step.title}
                  </h2>
                  <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
                    {step.description}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="rounded-xl border border-primary/20 bg-secondary p-6 text-center text-secondary-foreground shadow-inner">
          <h3 className="text-lg font-bold text-accent">
            অর্ডার করতে কোনো সমস্যা হচ্ছে?
          </h3>
          <p className="mt-2 text-sm text-secondary-foreground/80">
            আমাদের সাথে যোগাযোগ করুন—অর্ডার সম্পন্ন করতে আমরা আপনাকে সাহায্য করব।
          </p>
        </div>
      </div>
    </div>
  );
};

export default HowToOrderPage;

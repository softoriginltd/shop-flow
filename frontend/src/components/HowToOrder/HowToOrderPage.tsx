import React from "react";
import {
  CheckCircle2,
  CreditCard,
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
      "Shop Flow-এর ক্যাটাগরি বা সার্চ থেকে পণ্য খুঁজে ছবি, দাম, স্টক ও বিস্তারিত তথ্য দেখে নিন।",
  },
  {
    icon: <PackageCheck className="h-6 w-6 text-primary" />,
    number: "০২",
    title: "পণ্যের বিস্তারিত দেখুন",
    description:
      "পণ্যের বিবরণ, মূল্য এবং প্রযোজ্য অফার যাচাই করে অর্ডারের জন্য প্রস্তুত হন।",
  },
  {
    icon: <PackageCheck className="h-6 w-6 text-primary" />,
    number: "০৩",
    title: "অর্ডার ফর্ম পূরণ করুন",
    description:
      "পণ্য পাতার অর্ডার ফর্মে আপনার নাম, সচল মোবাইল নম্বর, ডেলিভারি এলাকা এবং সম্পূর্ণ ঠিকানা লিখুন।",
  },
  {
    icon: <CreditCard className="h-6 w-6 text-primary" />,
    number: "০৪",
    title: "ডেলিভারি চার্জ দেখে নিন",
    description:
      "ঢাকার ভেতর বা বাইরের এলাকা নির্বাচন করলে প্রযোজ্য চার্জ মোট টাকার সঙ্গে যোগ হবে। কোনো পণ্যে ফ্রি ডেলিভারি চালু থাকলে সেটিও ফর্মে দেখানো হবে।",
  },
  {
    icon: <CheckCircle2 className="h-6 w-6 text-primary" />,
    number: "০৫",
    title: "অর্ডার নিশ্চিত করুন",
    description:
      "মোট টাকা ও ঠিকানা যাচাই করে অর্ডার কনফার্ম করুন। Shop Flow-এর প্রতিনিধি অর্ডারটি নিশ্চিত করতে আপনার সঙ্গে যোগাযোগ করতে পারেন।",
  },
  {
    icon: <Truck className="h-6 w-6 text-primary" />,
    number: "০৬",
    title: "পণ্য গ্রহণ করুন",
    description:
      "পণ্য হাতে পাওয়ার পর অর্ডারের মোট টাকা পরিশোধ করুন। ডেলিভারির সময় অর্ডারের তথ্য সঙ্গে রাখুন।",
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

        <section className="rounded-xl border border-primary/20 bg-card p-6 shadow-sm sm:p-8">
          <div className="max-w-3xl">
            <p className="text-sm font-bold text-primary">বিকল্প অর্ডার পদ্ধতি</p>
            <h2 className="mt-1 text-2xl font-bold text-foreground">
              WhatsApp বা Messenger-এ অর্ডার করুন
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground sm:text-base">
              পণ্যের পাতায় থাকা WhatsApp Order অথবা Messenger Order বাটনে চাপ দিন।
              WhatsApp-এ পণ্যের নাম, কোড, দাম ও লিংকসহ মেসেজ তৈরি হবে; Messenger-এ
              পণ্যের লিংকসহ চ্যাট খুলবে।
            </p>
          </div>

          <ol className="mt-6 grid gap-4 md:grid-cols-3">
            {[
              {
                number: "০১",
                title: "পণ্য পাঠান",
                description:
                  "পণ্যের পাতার WhatsApp বা Messenger বাটন থেকে আমাদের চ্যাট খুলুন।",
              },
              {
                number: "০২",
                title: "ডেলিভারির তথ্য দিন",
                description:
                  "চ্যাটে আপনার নাম, সচল মোবাইল নম্বর, এলাকা ও সম্পূর্ণ ঠিকানা লিখুন।",
              },
              {
                number: "০৩",
                title: "অর্ডার নিশ্চিত করুন",
                description:
                  "Shop Flow-এর প্রতিনিধির সঙ্গে পণ্যের প্রাপ্যতা, ডেলিভারি চার্জ ও পরিশোধের নিয়ম নিশ্চিত করে অর্ডার চূড়ান্ত করুন।",
              },
            ].map((step) => (
              <li key={step.number} className="rounded-lg bg-accent/50 p-4">
                <p className="text-xs font-bold tracking-widest text-primary">
                  ধাপ {step.number}
                </p>
                <h3 className="mt-1 font-semibold text-foreground">{step.title}</h3>
                <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                  {step.description}
                </p>
              </li>
            ))}
          </ol>

          <p className="mt-4 rounded-lg bg-primary/5 p-3 text-sm leading-relaxed text-muted-foreground">
            WhatsApp বা Messenger-এ মেসেজ পাঠালে ওয়েবসাইটের অর্ডার নিজে থেকে তৈরি হয় না;
            প্রতিনিধির সঙ্গে কথা বলে অর্ডার নিশ্চিত করুন।
          </p>
        </section>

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

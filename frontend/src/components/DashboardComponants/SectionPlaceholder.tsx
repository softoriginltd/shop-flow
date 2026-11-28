import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

type SectionPlaceholderProps = {
  eyebrow: string;
  title: string;
  description: string;
  notes?: string[];
};

export default function SectionPlaceholder({
  eyebrow,
  title,
  description,
  notes = [],
}: SectionPlaceholderProps) {
  return (
    <section className="mx-auto max-w-5xl space-y-6 p-4 sm:p-6 lg:p-8">
      <div>
        <p className="text-sm font-medium text-primary">{eyebrow}</p>
        <h1 className="mt-1 text-3xl font-semibold text-secondary">{title}</h1>
        <p className="mt-2 text-sm text-muted-foreground">{description}</p>
      </div>

      <Card className="border-0 shadow-sm">
        {/* <CardHeader>
          <CardTitle className="text-lg text-secondary">{title}</CardTitle>
        </CardHeader> */}
        <CardContent className="space-y-3 text-sm text-muted-foreground">
          <p>This section is comming soon</p>
          {notes.length > 0 && (
            <ul className="list-disc space-y-2 pl-5">
              {notes.map((note) => (
                <li key={note}>{note}</li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </section>
  );
}

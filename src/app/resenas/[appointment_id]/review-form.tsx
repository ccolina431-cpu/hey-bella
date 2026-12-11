"use client";

import { useState } from "react";
import { Loader2, Star, CheckCircle2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

export function ReviewForm({
  appointmentId,
  customerFirstName,
}: {
  appointmentId: string;
  customerFirstName: string;
}) {
  const [renderedAt] = useState(() => Date.now());
  const [rating, setRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);
  const [comment, setComment] = useState("");
  const [website, setWebsite] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  async function handleSubmit() {
    if (rating === 0) {
      setError("Elige una puntuación.");
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/resenas", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          appointment_id: appointmentId,
          rating,
          comment: comment || undefined,
          website,
          rendered_at: renderedAt,
        }),
      });
      const body = await res.json();
      if (!res.ok || !body.ok) {
        setError(body.error ?? "No se pudo enviar la valoración.");
        return;
      }
      setDone(true);
    } catch {
      setError("No se pudo enviar la valoración. Comprueba tu conexión e inténtalo de nuevo.");
    } finally {
      setSubmitting(false);
    }
  }

  if (done) {
    return (
      <div className="rounded-xl border border-border bg-card p-6 text-center">
        <CheckCircle2 className="mx-auto mb-3 size-8 text-primary" />
        <p className="font-medium">¡Gracias por tu valoración{customerFirstName ? `, ${customerFirstName}` : ""}!</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex gap-1">
        {[1, 2, 3, 4, 5].map((value) => (
          <button
            key={value}
            type="button"
            onClick={() => setRating(value)}
            onMouseEnter={() => setHoverRating(value)}
            onMouseLeave={() => setHoverRating(0)}
            aria-label={`${value} estrellas`}
          >
            <Star
              className={cn(
                "size-8 transition-colors",
                (hoverRating || rating) >= value ? "fill-primary text-primary" : "text-muted-foreground",
              )}
            />
          </button>
        ))}
      </div>

      <Textarea
        placeholder="Cuéntanos qué tal fue tu experiencia (opcional)"
        value={comment}
        onChange={(e) => setComment(e.target.value)}
        rows={4}
      />

      <input
        type="text"
        name="website"
        value={website}
        onChange={(e) => setWebsite(e.target.value)}
        tabIndex={-1}
        autoComplete="off"
        className="hidden"
        aria-hidden="true"
      />

      {error && <p className="text-sm text-destructive">{error}</p>}

      <Button onClick={handleSubmit} disabled={submitting} className="w-full">
        {submitting ? <Loader2 className="size-4 animate-spin" /> : "Enviar valoración"}
      </Button>
    </div>
  );
}

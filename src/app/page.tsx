import { redirect } from "next/navigation";

export default function Home() {
  // El portal público de reservas (sección 9 del encargo) vive en /reservar.
  // Hasta que esté construido, la raíz lleva al acceso del panel.
  redirect("/login");
}

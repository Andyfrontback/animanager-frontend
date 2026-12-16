// src/features/home/components/TiltCard.tsx
import { motion, useMotionValue, useSpring, useTransform } from "motion/react";
import type { ReactNode } from "react";
import { Link } from "react-router";
import { cn } from "@/lib/utils";

interface TiltCardProps {
  title?: string;
  description?: string;
  image: string;
  altText: string;
  // Qué parte de la imagen mostrar al recortarla ("X Y"). Ej: "center 20%" = parte de arriba
  imagePosition?: string;
  cardHref?: string;
  layoutType?: "vertical" | "horizontal" | "mini";
  className?: string;
  children?: ReactNode;
}

type LayoutType = NonNullable<TiltCardProps["layoutType"]>;

// Zona que ocupa la imagen. El resto de la card es el espacio del texto (fondo sólido)
const IMAGE_AREA_BY_LAYOUT: Record<LayoutType, string> = {
  // Hasta lg: imagen arriba y 11rem libres abajo para el texto.
  // Desde lg: imagen en los 2/3 de la derecha y el tercio izquierdo para el texto
  horizontal: "inset-x-0 top-0 bottom-44 lg:bottom-0 lg:left-1/3",
  // Imagen arriba; 11rem (bottom-44) libres abajo para el texto
  vertical: "inset-x-0 top-0 bottom-44",
  mini: "inset-0",
};

export const TiltCard = ({
  title,
  description,
  image,
  altText,
  cardHref,
  imagePosition = "center",
  layoutType = "vertical",
  className,
  children,
}: TiltCardProps) => {
  const x = useMotionValue(0);
  const y = useMotionValue(0);

  const mouseXSpring = useSpring(x, { stiffness: 300, damping: 30 });
  const mouseYSpring = useSpring(y, { stiffness: 300, damping: 30 });

  const rotateX = useTransform(mouseYSpring, [-0.5, 0.5], ["10deg", "-10deg"]);
  const rotateY = useTransform(mouseXSpring, [-0.5, 0.5], ["-10deg", "10deg"]);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const width = rect.width;
    const height = rect.height;
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;

    const xPct = mouseX / width - 0.5;
    const yPct = mouseY / height - 0.5;

    x.set(xPct);
    y.set(yPct);
  };

  const handleMouseLeave = () => {
    x.set(0);
    y.set(0);
  };

  return (
    /* 1. EL CONTENEDOR DE PERSPECTIVA (Crucial para que no se deforme) */
    <Link
      to={cardHref || "#"}
      className={cn(
        "relative w-full h-full perspective-[1000px] block group/card hover:z-40 transition-all duration-300",
        className,
      )}
    >
      <motion.div
        // Sroll Animation
        initial={{ opacity: 0, y: 40 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-100px" }}
        transition={{ duration: 0.6, ease: "easeOut" }}
        // Tilt Card Config
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        style={{
          rotateX,
          rotateY,
          transformStyle: "preserve-3d",
        }}
        className={cn(
          "relative w-full h-full rounded-2xl overflow-hidden group cursor-pointer border-2 border-border/50 hover:border-primary/50 transition-colors shadow-2xl min-h-96 md:min-h-70 bg-background",
          layoutType === "horizontal" ? "flex flex-row" : "flex flex-col",
          layoutType === "mini" && "justify-center items-center text-center",
        )}
      >
        {/* 2. ZONA DE IMAGEN (empujada hacia atrás para dar profundidad).
            overflow-hidden: el zoom del hover no se sale de su zona ni invade el texto */}
        <div
          className={cn(
            "absolute z-0 overflow-hidden",
            IMAGE_AREA_BY_LAYOUT[layoutType],
          )}
          style={{ transform: "translateZ(-20px)" }}
        >
          <div
            className="absolute inset-0 bg-cover transition-transform duration-500 group-hover:scale-110"
            style={{
              backgroundImage: `url(${image})`,
              backgroundPosition: imagePosition,
            }}
            role="img"
            aria-label={altText}
          />
        </div>

        {/* 3. CAPA DECORATIVA: Corner Brackets y Glow Line inspirados en Atropos (Nivel 1) */}
        <div
          className="absolute inset-0 z-10 pointer-events-none"
          style={{ transform: "translateZ(30px)" }}
        >
          {/* Esquinas */}
          <div className="absolute top-5 left-5 w-6 h-6 border-t-2 border-l-2 opacity-40 border-primary group-hover:opacity-100 transition-opacity duration-300" />
          <div className="absolute top-5 right-5 w-6 h-6 border-t-2 border-r-2 opacity-40 border-primary group-hover:opacity-100 transition-opacity duration-300" />
          <div className="absolute bottom-5 left-5 w-6 h-6 border-b-2 border-l-2 opacity-40 border-primary group-hover:opacity-100 transition-opacity duration-300" />
          <div className="absolute right-5 bottom-5 w-6 h-6 border-r-2 border-b-2 opacity-40 border-primary group-hover:opacity-100 transition-opacity duration-300" />

          {/* Línea de brillo inferior */}
          <div className="absolute right-0 bottom-0 left-0 h-1 bg-linear-to-r from-transparent via-primary to-transparent opacity-50 group-hover:opacity-100 transition-opacity duration-300" />
        </div>

        {/* 4. CAPA CONTENIDO: Texto y Botones (Nivel 2 - ¡Flotando!).
            En la horizontal (desde lg) ocupa exactamente el tercio izquierdo */}
        <div
          className={cn(
            "relative z-20 p-8 h-full w-full flex flex-col justify-end",
            layoutType === "horizontal" && "lg:w-1/3 lg:justify-center",
            layoutType === "mini" && "p-4",
          )}
          style={{ transform: "translateZ(50px)" }}
        >
          <div className="max-w-xs">
            {title && (
              <h3 className="text-2xl md:text-3xl font-extrabold mb-2 tracking-tight">
                {title}
              </h3>
            )}
            {description && (
              <p className="text-muted-foreground text-sm mb-5 font-medium">
                {description}
              </p>
            )}
            {children}
          </div>
        </div>
      </motion.div>
    </Link>
  );
};

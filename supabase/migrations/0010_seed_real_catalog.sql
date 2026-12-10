-- Heybella — 0010: catálogo real de servicios (datos reales del negocio,
-- extraídos con autorización explícita del usuario desde su cuenta real de
-- Fresha; no son datos de demostración).

do $$
declare
  v_location_id uuid := '4c195898-b0d0-4d92-9ed6-58ed449dc85d';
  v_category_id uuid;
  v_service_id uuid;
begin

  -- Peinados
  insert into service_categories (name, display_order) values ('Peinados', 10)
    returning id into v_category_id;
  insert into services (category_id, name, description, duration_minutes)
    values (v_category_id, 'Semirecogido', 'Para eventos', 60)
    returning id into v_service_id;
  insert into location_services (service_id, location_id, price)
    values (v_service_id, v_location_id, 39);
  insert into services (category_id, name, description, duration_minutes)
    values (v_category_id, 'Recogido', null, 60)
    returning id into v_service_id;
  insert into location_services (service_id, location_id, price)
    values (v_service_id, v_location_id, 49);
  insert into services (category_id, name, description, duration_minutes)
    values (v_category_id, 'Promo corte y peinado (cabello corto)', null, 60)
    returning id into v_service_id;
  insert into location_services (service_id, location_id, price)
    values (v_service_id, v_location_id, 34);
  insert into services (category_id, name, description, duration_minutes)
    values (v_category_id, 'Promo Corte y peinado (cabello largo)', null, 75)
    returning id into v_service_id;
  insert into location_services (service_id, location_id, price)
    values (v_service_id, v_location_id, 49);
  insert into services (category_id, name, description, duration_minutes)
    values (v_category_id, 'Promo corte y peinado (cabello medio)', 'Corte y peinado con estilo, Incluye lavado y secado. El precio varía dependiendo el largo del cabello', 60)
    returning id into v_service_id;
  insert into location_services (service_id, location_id, price)
    values (v_service_id, v_location_id, 42);
  insert into services (category_id, name, description, duration_minutes)
    values (v_category_id, 'Lavado y Secado (corto)', null, 30)
    returning id into v_service_id;
  insert into location_services (service_id, location_id, price)
    values (v_service_id, v_location_id, 17);
  insert into services (category_id, name, description, duration_minutes)
    values (v_category_id, 'Lavado y secado (largo)', null, 60)
    returning id into v_service_id;
  insert into location_services (service_id, location_id, price)
    values (v_service_id, v_location_id, 32);
  insert into services (category_id, name, description, duration_minutes)
    values (v_category_id, 'Lavado y secado (medio)', null, 45)
    returning id into v_service_id;
  insert into location_services (service_id, location_id, price)
    values (v_service_id, v_location_id, 25);

  -- Tratamientos y Terapias Corporales
  insert into service_categories (name, display_order) values ('Tratamientos y Terapias Corporales', 20)
    returning id into v_category_id;
  insert into services (category_id, name, description, duration_minutes)
    values (v_category_id, 'Drenaje Linfático', null, 50)
    returning id into v_service_id;
  insert into location_services (service_id, location_id, price)
    values (v_service_id, v_location_id, 55);

  -- Cejas y Tinte de Pestañas
  insert into service_categories (name, display_order) values ('Cejas y Tinte de Pestañas', 30)
    returning id into v_category_id;
  insert into services (category_id, name, description, duration_minutes)
    values (v_category_id, 'Tinte de Pestañas', null, 15)
    returning id into v_service_id;
  insert into location_services (service_id, location_id, price)
    values (v_service_id, v_location_id, 10);
  insert into services (category_id, name, description, duration_minutes)
    values (v_category_id, 'Color Cejas Henna', null, 15)
    returning id into v_service_id;
  insert into location_services (service_id, location_id, price)
    values (v_service_id, v_location_id, 10);

  -- Definición y Depilación de Cejas
  insert into service_categories (name, display_order) values ('Definición y Depilación de Cejas', 40)
    returning id into v_category_id;
  insert into services (category_id, name, description, duration_minutes)
    values (v_category_id, 'Depilación Cejas con Pinzas', null, 15)
    returning id into v_service_id;
  insert into location_services (service_id, location_id, price)
    values (v_service_id, v_location_id, 13.5);
  insert into services (category_id, name, description, duration_minutes)
    values (v_category_id, 'Depilación Cera Cejas Y Labio', null, 15)
    returning id into v_service_id;
  insert into location_services (service_id, location_id, price)
    values (v_service_id, v_location_id, 18.5);
  insert into services (category_id, name, description, duration_minutes)
    values (v_category_id, 'Depilación con Hilo Cejas Diseño', null, 15)
    returning id into v_service_id;
  insert into location_services (service_id, location_id, price)
    values (v_service_id, v_location_id, 14.5);
  insert into services (category_id, name, description, duration_minutes)
    values (v_category_id, 'Laminación de Cejas', 'La laminación de cejas es un tratamiento estético destinado a definir y controlar el vello rebelde. El tratamiento inicia con la limpieza de la zona a tratar y el peinado de las cejas con productos especiales que suavizan el pelo y lo hace manejable. Posteriormente, se aplica un alisado químico con productos profesionales que fijan la forma de la ceja y permiten definir el diseño de manera permanente, este tratamiento culmina con una hidratación profunda de la zona para un resultado lindo, natural y estilizado.', 60)
    returning id into v_service_id;
  insert into location_services (service_id, location_id, price)
    values (v_service_id, v_location_id, 40);

  -- Extensiones de Pestañas
  insert into service_categories (name, display_order) values ('Extensiones de Pestañas', 50)
    returning id into v_category_id;
  insert into services (category_id, name, description, duration_minutes)
    values (v_category_id, 'Extensiones de Pestañas - Extensión de pestañas clasica (Natural)', null, 75)
    returning id into v_service_id;
  insert into location_services (service_id, location_id, price)
    values (v_service_id, v_location_id, 40);
  insert into services (category_id, name, description, duration_minutes)
    values (v_category_id, 'Extensiones de Pestañas - Extensión de pestañas efecto humedo', null, 75)
    returning id into v_service_id;
  insert into location_services (service_id, location_id, price)
    values (v_service_id, v_location_id, 50);
  insert into services (category_id, name, description, duration_minutes)
    values (v_category_id, 'Extensiones de Pestañas - Extensiones de Pestañas Híbridas', null, 90)
    returning id into v_service_id;
  insert into location_services (service_id, location_id, price)
    values (v_service_id, v_location_id, 60);
  insert into services (category_id, name, description, duration_minutes)
    values (v_category_id, 'Extensiones de Pestañas - Extensiones de Pestañas Volumen Ruso', null, 105)
    returning id into v_service_id;
  insert into location_services (service_id, location_id, price)
    values (v_service_id, v_location_id, 80);
  insert into services (category_id, name, description, duration_minutes)
    values (v_category_id, 'Lifting de Pestañas', null, 60)
    returning id into v_service_id;
  insert into location_services (service_id, location_id, price)
    values (v_service_id, v_location_id, 50);
  insert into services (category_id, name, description, duration_minutes)
    values (v_category_id, 'Relleno de Extensiones de Pestañas - Relleno Humedo', null, 45)
    returning id into v_service_id;
  insert into location_services (service_id, location_id, price)
    values (v_service_id, v_location_id, 35);
  insert into services (category_id, name, description, duration_minutes)
    values (v_category_id, 'Relleno de Extensiones de Pestañas - Relleno Híbrido', null, 45)
    returning id into v_service_id;
  insert into location_services (service_id, location_id, price)
    values (v_service_id, v_location_id, 45);
  insert into services (category_id, name, description, duration_minutes)
    values (v_category_id, 'Relleno de Extensiones de Pestañas - Relleno Natural', null, 45)
    returning id into v_service_id;
  insert into location_services (service_id, location_id, price)
    values (v_service_id, v_location_id, 30);
  insert into services (category_id, name, description, duration_minutes)
    values (v_category_id, 'Relleno de Extensiones de Pestañas - Relleno Volumen Ruso', null, 60)
    returning id into v_service_id;
  insert into location_services (service_id, location_id, price)
    values (v_service_id, v_location_id, 55);
  insert into services (category_id, name, description, duration_minutes)
    values (v_category_id, 'Retirar Extensiones de Pestañas', null, 30)
    returning id into v_service_id;
  insert into location_services (service_id, location_id, price)
    values (v_service_id, v_location_id, 10);

  -- Tratamientos Capilares
  insert into service_categories (name, display_order) values ('Tratamientos Capilares', 60)
    returning id into v_category_id;
  insert into services (category_id, name, description, duration_minutes)
    values (v_category_id, 'Tratamiento Antifrizz (consultar largo de cabello)', 'Tratamiento diseñado para todo tipo de cabello, especialmente para cabello debilitados, finos y dañados por tratamientos químicos o acción mecánica. Su misión principal es reorganizar y estructurar la queratina interna de la fibra capilar. Rejuvenece, revive, reorganiza y llena la fibra capilar recuperando la vitalidad, fuerza y brillo natural del cabello regenerándolo significativamente.', 90)
    returning id into v_service_id;
  insert into location_services (service_id, location_id, price)
    values (v_service_id, v_location_id, 69);
  insert into services (category_id, name, description, duration_minutes)
    values (v_category_id, 'Botox capilar', 'Tratamiento intensivo que repara, hidrata y devuelve el brillo al cabello. Reduce el frizz sella puntas y deja el cabello suave manejable sin alisarlo. Ideal para cabellos secos, dañado o con mucho volumen. Resultado: cabello más sano, fuerte y luminoso.', 90)
    returning id into v_service_id;
  insert into location_services (service_id, location_id, price)
    values (v_service_id, v_location_id, 80);
  insert into services (category_id, name, description, duration_minutes)
    values (v_category_id, 'Bótox Capilar', 'Tratamiento de reparación profunda que nutre, hidrata y restaura el brillo del cabello, dejándolo suave, manejable y sin frizz', 120)
    returning id into v_service_id;
  insert into location_services (service_id, location_id, price)
    values (v_service_id, v_location_id, 60);
  insert into services (category_id, name, description, duration_minutes)
    values (v_category_id, 'Tratamiento Capilar', null, 150)
    returning id into v_service_id;
  insert into location_services (service_id, location_id, price)
    values (v_service_id, v_location_id, 49);

  -- Color
  insert into service_categories (name, display_order) values ('Color', 70)
    returning id into v_category_id;
  insert into services (category_id, name, description, duration_minutes)
    values (v_category_id, 'Matizado', 'Servicio que neutraliza tonos amarillos, naranjas o indeseados en el cabello, logrando un color más uniforme y luminoso. El servicio no incluye el peinado final', 60)
    returning id into v_service_id;
  insert into location_services (service_id, location_id, price)
    values (v_service_id, v_location_id, 25);
  insert into services (category_id, name, description, duration_minutes)
    values (v_category_id, 'Color Raíz', null, 120)
    returning id into v_service_id;
  insert into location_services (service_id, location_id, price)
    values (v_service_id, v_location_id, 38);
  insert into services (category_id, name, description, duration_minutes)
    values (v_category_id, 'Color Completo - Cabello corto', 'Coloración en todo el cabello', 120)
    returning id into v_service_id;
  insert into location_services (service_id, location_id, price)
    values (v_service_id, v_location_id, 60);
  insert into services (category_id, name, description, duration_minutes)
    values (v_category_id, 'Color Completo - Cabello largo', 'Coloración en todo el cabello', 150)
    returning id into v_service_id;
  insert into location_services (service_id, location_id, price)
    values (v_service_id, v_location_id, 70);

  -- Depilación
  insert into service_categories (name, display_order) values ('Depilación', 80)
    returning id into v_category_id;
  insert into services (category_id, name, description, duration_minutes)
    values (v_category_id, 'Depilación Cera Medios Brazos - Medios Brazos', null, 15)
    returning id into v_service_id;
  insert into location_services (service_id, location_id, price)
    values (v_service_id, v_location_id, 10);
  insert into services (category_id, name, description, duration_minutes)
    values (v_category_id, 'Depilación Cera Medios Brazos - Brazos Completos', null, 35)
    returning id into v_service_id;
  insert into location_services (service_id, location_id, price)
    values (v_service_id, v_location_id, 17);
  insert into services (category_id, name, description, duration_minutes)
    values (v_category_id, 'Depilación Cera Piernas - Medias Piernas', null, 40)
    returning id into v_service_id;
  insert into location_services (service_id, location_id, price)
    values (v_service_id, v_location_id, 15);
  insert into services (category_id, name, description, duration_minutes)
    values (v_category_id, 'Depilación Cera Piernas - Piernas Completas', null, 45)
    returning id into v_service_id;
  insert into location_services (service_id, location_id, price)
    values (v_service_id, v_location_id, 30);
  insert into services (category_id, name, description, duration_minutes)
    values (v_category_id, 'Depilación Cera Barbilla', null, 15)
    returning id into v_service_id;
  insert into location_services (service_id, location_id, price)
    values (v_service_id, v_location_id, 4);
  insert into services (category_id, name, description, duration_minutes)
    values (v_category_id, 'Depilación de Cejas con cera', null, 15)
    returning id into v_service_id;
  insert into location_services (service_id, location_id, price)
    values (v_service_id, v_location_id, 12.5);
  insert into services (category_id, name, description, duration_minutes)
    values (v_category_id, 'Depilación Cera Labio Superior', null, 15)
    returning id into v_service_id;
  insert into location_services (service_id, location_id, price)
    values (v_service_id, v_location_id, 8);
  insert into services (category_id, name, description, duration_minutes)
    values (v_category_id, 'Depilación con Hilo Cara Completa', null, 30)
    returning id into v_service_id;
  insert into location_services (service_id, location_id, price)
    values (v_service_id, v_location_id, 25);
  insert into services (category_id, name, description, duration_minutes)
    values (v_category_id, 'Depilación Con Hilo Frente', null, 15)
    returning id into v_service_id;
  insert into location_services (service_id, location_id, price)
    values (v_service_id, v_location_id, 8);
  insert into services (category_id, name, description, duration_minutes)
    values (v_category_id, 'Depilación con Hilo Labio Superior', null, 15)
    returning id into v_service_id;
  insert into location_services (service_id, location_id, price)
    values (v_service_id, v_location_id, 8);
  insert into services (category_id, name, description, duration_minutes)
    values (v_category_id, 'Depilación Hilo Barbilla', null, 15)
    returning id into v_service_id;
  insert into location_services (service_id, location_id, price)
    values (v_service_id, v_location_id, 8);
  insert into services (category_id, name, description, duration_minutes)
    values (v_category_id, 'Depilación Hilo Rostro Completo', 'Esta depilación consiste en depilar con la técnica del hilo todo el rostro, incluyendo el diseño de cejas. Demora más en salir el bello que otras técnicas de depilación, irrita menos y no tira tanto de los párpados.', 30)
    returning id into v_service_id;
  insert into location_services (service_id, location_id, price)
    values (v_service_id, v_location_id, 25);

  -- Cortes
  insert into service_categories (name, display_order) values ('Cortes', 90)
    returning id into v_category_id;
  insert into services (category_id, name, description, duration_minutes)
    values (v_category_id, 'Corte Mujer', null, 55)
    returning id into v_service_id;
  insert into location_services (service_id, location_id, price)
    values (v_service_id, v_location_id, 19);
  insert into services (category_id, name, description, duration_minutes)
    values (v_category_id, 'Corte y Peinado', 'Lavado, corte y peinado con estilo', 60)
    returning id into v_service_id;
  insert into location_services (service_id, location_id, price)
    values (v_service_id, v_location_id, 39);

  -- Peinados Elaborados
  insert into service_categories (name, display_order) values ('Peinados Elaborados', 100)
    returning id into v_category_id;
  insert into services (category_id, name, description, duration_minutes)
    values (v_category_id, 'Suplemento de retiro', null, 15)
    returning id into v_service_id;
  insert into location_services (service_id, location_id, price)
    values (v_service_id, v_location_id, 3);

  -- Mechas y Decoloración
  insert into service_categories (name, display_order) values ('Mechas y Decoloración', 110)
    returning id into v_category_id;
  insert into services (category_id, name, description, duration_minutes)
    values (v_category_id, 'Mechas', 'Servicio de mechas que le aporta luminosidad al cabello gracias al cambio de tonalidad. Consultar con el profesional directamente. +34 624998170', 120)
    returning id into v_service_id;
  insert into location_services (service_id, location_id, price)
    values (v_service_id, v_location_id, 99);
  insert into services (category_id, name, description, duration_minutes)
    values (v_category_id, 'Mechas Media Cabeza', 'Diseño de color personalizado', 155)
    returning id into v_service_id;
  insert into location_services (service_id, location_id, price)
    values (v_service_id, v_location_id, 60);

  -- Manicuras, Extensiones y Tratamientos
  insert into service_categories (name, display_order) values ('Manicuras, Extensiones y Tratamientos', 120)
    returning id into v_category_id;
  insert into services (category_id, name, description, duration_minutes)
    values (v_category_id, 'Suplemento francesa', null, 15)
    returning id into v_service_id;
  insert into location_services (service_id, location_id, price)
    values (v_service_id, v_location_id, 4);
  insert into services (category_id, name, description, duration_minutes)
    values (v_category_id, 'Decoración Uña', null, 15)
    returning id into v_service_id;
  insert into location_services (service_id, location_id, price)
    values (v_service_id, v_location_id, 1.5);
  insert into services (category_id, name, description, duration_minutes)
    values (v_category_id, 'Decoración Uñas', 'Incluye 10 uñas', 15)
    returning id into v_service_id;
  insert into location_services (service_id, location_id, price)
    values (v_service_id, v_location_id, 12);
  insert into services (category_id, name, description, duration_minutes)
    values (v_category_id, 'Extensión de uñas acrygel/polygel', 'La extensión de uñas de acrígel o polygel, permite crear uñas sutiles y elegantes, se caracterizan por la gran resistencia del acrílico y la elasticidad del gel. Es un compuesto único, que nace de la unión de los mejores productos de calidad, que no necesitan monómeros para su procesamiento. Es posible hacer alargamientos o simples coberturas, que dan a la uña un efecto extremadamente natural y duradero.', 90)
    returning id into v_service_id;
  insert into location_services (service_id, location_id, price)
    values (v_service_id, v_location_id, 45);
  insert into services (category_id, name, description, duration_minutes)
    values (v_category_id, 'Extensión de uñas sof gel', 'Sof gel es una técnica de extensión de uña tipo tip de gel, rápida aplicación duración de máximo 2 semanas, incluye esmalte permanente y refuerzo', 90)
    returning id into v_service_id;
  insert into location_services (service_id, location_id, price)
    values (v_service_id, v_location_id, 40);
  insert into services (category_id, name, description, duration_minutes)
    values (v_category_id, 'Extensión Uñas polygel/acrygel', 'La reconstrucción de uñas de acrígel o polygel, permite crear uñas sutiles y elegantes, se caracterizan por la gran resistencia del acrílico y la elasticidad del gel. Es un compuesto único, que nace de la unión de los mejores productos de calidad, que no necesitan monómeros para su procesamiento. Es posible hacer alargamientos o simples coberturas, que dan a la uña un efecto extremadamente natural y duradero.', 90)
    returning id into v_service_id;
  insert into location_services (service_id, location_id, price)
    values (v_service_id, v_location_id, 45);
  insert into services (category_id, name, description, duration_minutes)
    values (v_category_id, 'Manicura', null, 30)
    returning id into v_service_id;
  insert into location_services (service_id, location_id, price)
    values (v_service_id, v_location_id, 15);
  insert into services (category_id, name, description, duration_minutes)
    values (v_category_id, 'Manicura esmaltado normal', null, 30)
    returning id into v_service_id;
  insert into location_services (service_id, location_id, price)
    values (v_service_id, v_location_id, 18.9);
  insert into services (category_id, name, description, duration_minutes)
    values (v_category_id, 'Manicura fortalecedora/Refuerzo', 'Esta es una manicura con recubrimiento de gel, no alarga la uña, es encima de la uña natural. No es una uña postiza. Se retira igual que el semipermanente. Tiene más durabilidad que solo la manicura semipermanente. No se escaman ni descascarillan las uñas. Se recomienda cambiarla cada 3 semanas. El precio incluye color semipermanente.', 80)
    returning id into v_service_id;
  insert into location_services (service_id, location_id, price)
    values (v_service_id, v_location_id, 35);
  insert into services (category_id, name, description, duration_minutes)
    values (v_category_id, 'Manicura fortalecedora Acrigel', 'Manicura fortalecedora y resistente para uña naturales largas', 90)
    returning id into v_service_id;
  insert into location_services (service_id, location_id, price)
    values (v_service_id, v_location_id, 37);
  insert into services (category_id, name, description, duration_minutes)
    values (v_category_id, 'Manicura Permanente', 'Servicio de manicura con acabado permanente que le proporciona un efecto de larga duración.', 50)
    returning id into v_service_id;
  insert into location_services (service_id, location_id, price)
    values (v_service_id, v_location_id, 25);
  insert into services (category_id, name, description, duration_minutes)
    values (v_category_id, 'Manicura spa normal', 'Hidratación profunda con parafina, exfoliación spa manos', 45)
    returning id into v_service_id;
  insert into location_services (service_id, location_id, price)
    values (v_service_id, v_location_id, 22.9);
  insert into services (category_id, name, description, duration_minutes)
    values (v_category_id, 'Manicura spa permanente', 'Manicura con exfoliación, parafina para una mayor hidratación vive la experiencia de spa de manos', 60)
    returning id into v_service_id;
  insert into location_services (service_id, location_id, price)
    values (v_service_id, v_location_id, 28);
  insert into services (category_id, name, description, duration_minutes)
    values (v_category_id, 'Reparación Uña Rota Acrílico', null, 15)
    returning id into v_service_id;
  insert into location_services (service_id, location_id, price)
    values (v_service_id, v_location_id, 5);
  insert into services (category_id, name, description, duration_minutes)
    values (v_category_id, 'Retirada Esmaltado Permanente', 'Incluye retirada de permanente, manicura limpieza y brillo de esmalte normal vitaminado', 30)
    returning id into v_service_id;
  insert into location_services (service_id, location_id, price)
    values (v_service_id, v_location_id, 12.5);
  insert into services (category_id, name, description, duration_minutes)
    values (v_category_id, 'Retirada+ esmalte normal', 'Retirada de esmalte permanente más manicura completa y esmaltado normal', 30)
    returning id into v_service_id;
  insert into location_services (service_id, location_id, price)
    values (v_service_id, v_location_id, 22);
  insert into services (category_id, name, description, duration_minutes)
    values (v_category_id, 'Retirada Extensiones de Uñas', 'La retirada de extensiones de uñas es un servicio que consiste en la eliminación de dichas extensiones. En primer lugar, se elimina la mayor parte del producto con la ayuda de un torno para, a continuación, limar la extensión restante de la uña, devolviéndole su aspecto natural.', 30)
    returning id into v_service_id;
  insert into location_services (service_id, location_id, price)
    values (v_service_id, v_location_id, 15);
  insert into services (category_id, name, description, duration_minutes)
    values (v_category_id, 'Suplemento Uñas', null, 15)
    returning id into v_service_id;
  insert into location_services (service_id, location_id, price)
    values (v_service_id, v_location_id, 10);
  insert into services (category_id, name, description, duration_minutes)
    values (v_category_id, 'Uñas Acrílicas con Esmaltado Permanente', null, 90)
    returning id into v_service_id;
  insert into location_services (service_id, location_id, price)
    values (v_service_id, v_location_id, 50);

  -- Masajes
  insert into service_categories (name, display_order) values ('Masajes', 130)
    returning id into v_category_id;
  insert into services (category_id, name, description, duration_minutes)
    values (v_category_id, 'Maderoterapia Corporal', 'Descubre una experiencia renovadora que combina técnicas ancestrales con el arte del masaje. La Maderoterapia Corporal te permite liberar tensiones y relajar el cuerpo.', 50)
    returning id into v_service_id;
  insert into location_services (service_id, location_id, price)
    values (v_service_id, v_location_id, 55);

  -- Corte Hombres
  insert into service_categories (name, display_order) values ('Corte Hombres', 140)
    returning id into v_category_id;
  insert into services (category_id, name, description, duration_minutes)
    values (v_category_id, 'Corte Hombre', null, 45)
    returning id into v_service_id;
  insert into location_services (service_id, location_id, price)
    values (v_service_id, v_location_id, 18);

  -- Pedicuras y Tratamientos Pies
  insert into service_categories (name, display_order) values ('Pedicuras y Tratamientos Pies', 150)
    returning id into v_category_id;
  insert into services (category_id, name, description, duration_minutes)
    values (v_category_id, 'Pedicura exprés normal', 'La pedicura exprés es limpieza y esmalte solo de uñas. No incluye durezas', 30)
    returning id into v_service_id;
  insert into location_services (service_id, location_id, price)
    values (v_service_id, v_location_id, 23.9);
  insert into services (category_id, name, description, duration_minutes)
    values (v_category_id, 'Pedicura exprés sin pintar', 'Corte y limpieza de uñas de los pies', 30)
    returning id into v_service_id;
  insert into location_services (service_id, location_id, price)
    values (v_service_id, v_location_id, 15);
  insert into services (category_id, name, description, duration_minutes)
    values (v_category_id, 'Pedicura express permanente', null, 45)
    returning id into v_service_id;
  insert into location_services (service_id, location_id, price)
    values (v_service_id, v_location_id, 28);
  insert into services (category_id, name, description, duration_minutes)
    values (v_category_id, 'Pedicura spa esmalte normal', 'La pedicura spa es una experiencia única de cuidado de los pies que engloba una amplia variedad de técnicas, productos y tratamientos específicos que mejoran la imagen y bienestar de los pies, al someterse estos al desgaste de la actividad diaria y los efectos del cambio de calzado habitual.', 60)
    returning id into v_service_id;
  insert into location_services (service_id, location_id, price)
    values (v_service_id, v_location_id, 35);
  insert into services (category_id, name, description, duration_minutes)
    values (v_category_id, 'Pedicura Spa Semipermanente', 'La pedicura spa es una experiencia única de cuidado de los pies que engloba una amplia variedad de técnicas, productos y tratamientos específicos que mejoran la imagen y bienestar de los pies, al someterse estos al desgaste de la actividad diaria y los efectos del cambio de calzado habitual.', 60)
    returning id into v_service_id;
  insert into location_services (service_id, location_id, price)
    values (v_service_id, v_location_id, 42.9);
  insert into services (category_id, name, description, duration_minutes)
    values (v_category_id, 'Pedicura spa sin pintar', 'La pedicura spa es una experiencia única de cuidado de los pies que engloba una amplia variedad de técnicas, productos y tratamientos específicos que mejoran la imagen y bienestar de los pies, al someterse estos al desgaste de la actividad diaria y los efectos del cambio de calzado habitual.', 60)
    returning id into v_service_id;
  insert into location_services (service_id, location_id, price)
    values (v_service_id, v_location_id, 32.5);
  insert into services (category_id, name, description, duration_minutes)
    values (v_category_id, 'Reconstrucción 1 uña pies', 'En acrílico', 15)
    returning id into v_service_id;
  insert into location_services (service_id, location_id, price)
    values (v_service_id, v_location_id, 6);

  -- Alisados
  insert into service_categories (name, display_order) values ('Alisados', 160)
    returning id into v_category_id;
  insert into services (category_id, name, description, duration_minutes)
    values (v_category_id, 'Alisado Orgánico', 'Alisado orgánico, formula compuesta por ingredientes vegetales cuidadosamente seleccionado para disciplinar y nutrir el cabello en profundidad. Está fórmula garantiza una hidratación profunda dejando el cabello, liso, suave, sedoso y radiante', 200)
    returning id into v_service_id;
  insert into location_services (service_id, location_id, price)
    values (v_service_id, v_location_id, 160);

end $$;

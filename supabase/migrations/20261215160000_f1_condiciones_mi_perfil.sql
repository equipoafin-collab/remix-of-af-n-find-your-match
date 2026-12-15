-- F1 (PLAN_FLUJO_CLIENTE) · El cliente ve y cambia desde su área sus condiciones de pareja y su respuesta sobre mascotas.
-- Las dos funciones son las de T16.1 y T16.2 con esos dos campos más. Los permisos no cambian (CREATE OR REPLACE).

-- Las mismas columnas que CAMPOS_MI_PERFIL en src/lib/cuestionario.ts (lo comprueba un test).
CREATE OR REPLACE FUNCTION public.mi_perfil()
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT (
    SELECT jsonb_object_agg(e.key, e.value)
    FROM jsonb_each(to_jsonb(p)) e
    WHERE e.key = ANY (ARRAY[
      'nombre_completo', 'email', 'telefono', 'edad', 'ciudad', 'zona', 'acepta_otras_zonas', 'estatura', 'peso', 'genero',
      'foto_url', 'tipo_relacion', 'busca_genero', 'hijos', 'tabaco', 'edad_min_busca', 'edad_max_busca', 'importa_vestir',
      'estilo_vestir', 'estilo_vestir_pareja', 'importa_politica', 'politica_pareja', 'tiene_tatuajes', 'tatuajes_pareja',
      'religion', 'importa_religion', 'religion_pareja', 'ideologia', 'alcohol', 'desea_casarse', 'valores_importantes',
      'deseo_familia', 'ambicion_profesional', 'nivel_social', 'estilo_vida_activo', 'necesidad_independencia', 'conflicto',
      'sentirse_querido', 'relacion_sana', 'fin_de_semana', 'hobbies', 'aprendizaje_ultima_relacion', 'vida_en_10_anios',
      'disc_respuestas', 'mascotas', 'condiciones'
    ])
  )
  FROM public.perfiles p
  WHERE p.user_id = auth.uid() AND public.perfil_tiene_area(p.id);
$$;

-- Campos: CAMPOS_EDITABLES y CAMPOS_CONDICIONES en src/lib/cuestionario.ts; provincias, valores y opciones, los de
-- _shared/preguntasClave.ts y _shared/condiciones.ts (lo comprueba un test). Devuelve lo que cambió.
CREATE OR REPLACE FUNCTION public.actualizar_mi_perfil(_cambios jsonb)
RETURNS text[]
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  _p public.perfiles;
  _n public.perfiles;
  _clave text;
  _cambiados text[] := '{}';
  _c jsonb;
  _validas jsonb;
  _provincias text[] := ARRAY[
    'Álava', 'Albacete', 'Alicante', 'Almería', 'Asturias', 'Ávila', 'Badajoz', 'Baleares', 'Barcelona', 'Bizkaia',
    'Burgos', 'Cáceres', 'Cádiz', 'Cantabria', 'Castellón', 'Ceuta', 'Ciudad Real', 'Córdoba', 'A Coruña', 'Cuenca',
    'Gipuzkoa', 'Girona', 'Granada', 'Guadalajara', 'Huelva', 'Huesca', 'Jaén', 'León', 'Lleida', 'Lugo',
    'Madrid', 'Málaga', 'Melilla', 'Murcia', 'Navarra', 'Ourense', 'Palencia', 'Las Palmas', 'Pontevedra', 'La Rioja',
    'Salamanca', 'Santa Cruz de Tenerife', 'Segovia', 'Sevilla', 'Soria', 'Tarragona', 'Teruel', 'Toledo', 'Valencia', 'Valladolid',
    'Zamora', 'Zaragoza', 'Otra'
  ];
  _valores text[] := ARRAY[
    'Familia', 'Honestidad', 'Fe/espiritualidad', 'Ambición', 'Libertad',
    'Estabilidad', 'Humor', 'Cultura', 'Salud/deporte', 'Compromiso social'
  ];
  -- Lo que se puede aceptar en cada condición (CLAVES_CUESTIONARIO y sus opciones en _shared/condiciones.ts).
  _opciones jsonb := '{
    "tabaco": ["No", "Ocasional", "Sí"],
    "alcohol": ["Nunca", "Ocasional", "Social", "Habitual"],
    "hijos": ["Tengo", "No tengo", "Quiero tener", "No quiero tener"],
    "mascotas": ["Tengo", "No tengo, pero me gustan", "No me gustan", "Tengo alergia"]
  }';
BEGIN
  SELECT * INTO _p FROM public.perfiles WHERE user_id = auth.uid() FOR UPDATE;
  IF NOT FOUND OR NOT public.perfil_tiene_area(_p.id) THEN
    RAISE EXCEPTION 'Tu área no está activa' USING ERRCODE = '42501';
  END IF;
  IF jsonb_typeof(_cambios) IS DISTINCT FROM 'object' THEN
    RAISE EXCEPTION 'Cambios no válidos' USING ERRCODE = '22023';
  END IF;

  FOR _clave IN SELECT jsonb_object_keys(_cambios) LOOP
    IF _clave <> ALL (ARRAY['zona', 'acepta_otras_zonas', 'edad_min_busca', 'edad_max_busca', 'valores_importantes', 'hobbies', 'mascotas', 'condiciones']) THEN
      RAISE EXCEPTION 'No se puede cambiar %', _clave USING ERRCODE = '22023';
    END IF;
  END LOOP;

  _n := _p;
  IF _cambios ? 'zona' THEN
    IF jsonb_typeof(_cambios->'zona') <> 'string' OR NOT (_cambios->>'zona' = ANY (_provincias)) THEN
      RAISE EXCEPTION 'Elige una provincia de la lista' USING ERRCODE = '22023';
    END IF;
    _n.zona := _cambios->>'zona';
  END IF;
  IF _cambios ? 'acepta_otras_zonas' THEN
    IF jsonb_typeof(_cambios->'acepta_otras_zonas') <> 'boolean' THEN
      RAISE EXCEPTION 'Respuesta no válida para otras provincias' USING ERRCODE = '22023';
    END IF;
    _n.acepta_otras_zonas := (_cambios->>'acepta_otras_zonas')::boolean;
  END IF;
  IF _cambios ? 'edad_min_busca' OR _cambios ? 'edad_max_busca' THEN
    IF (_cambios ? 'edad_min_busca' AND (jsonb_typeof(_cambios->'edad_min_busca') <> 'number' OR (_cambios->>'edad_min_busca') !~ '^\d{1,3}$'))
       OR (_cambios ? 'edad_max_busca' AND (jsonb_typeof(_cambios->'edad_max_busca') <> 'number' OR (_cambios->>'edad_max_busca') !~ '^\d{1,3}$')) THEN
      RAISE EXCEPTION 'La edad tiene que ser un número entero' USING ERRCODE = '22023';
    END IF;
    _n.edad_min_busca := coalesce((_cambios->>'edad_min_busca')::integer, _p.edad_min_busca);
    _n.edad_max_busca := coalesce((_cambios->>'edad_max_busca')::integer, _p.edad_max_busca);
    IF _n.edad_min_busca IS NULL OR _n.edad_max_busca IS NULL
       OR _n.edad_min_busca NOT BETWEEN 18 AND 99 OR _n.edad_max_busca NOT BETWEEN 18 AND 99 OR _n.edad_min_busca > _n.edad_max_busca THEN
      RAISE EXCEPTION 'La edad que buscas va de 18 a 99 y la mínima no puede pasar de la máxima' USING ERRCODE = '22023';
    END IF;
  END IF;
  IF _cambios ? 'valores_importantes' THEN
    IF jsonb_typeof(_cambios->'valores_importantes') <> 'array'
       OR jsonb_array_length(_cambios->'valores_importantes') NOT BETWEEN 1 AND 3
       OR EXISTS (SELECT 1 FROM jsonb_array_elements(_cambios->'valores_importantes') v
                  WHERE jsonb_typeof(v) <> 'string' OR NOT (v #>> '{}' = ANY (_valores)))
       OR (SELECT count(DISTINCT v) FROM jsonb_array_elements_text(_cambios->'valores_importantes') v) < jsonb_array_length(_cambios->'valores_importantes') THEN
      RAISE EXCEPTION 'Elige de 1 a 3 valores de la lista' USING ERRCODE = '22023';
    END IF;
    _n.valores_importantes := ARRAY(SELECT jsonb_array_elements_text(_cambios->'valores_importantes'));
  END IF;
  IF _cambios ? 'hobbies' THEN
    IF jsonb_typeof(_cambios->'hobbies') <> 'string' OR length(trim(_cambios->>'hobbies')) NOT BETWEEN 1 AND 1000 THEN
      RAISE EXCEPTION 'Cuéntanos tus aficiones (hasta 1.000 caracteres)' USING ERRCODE = '22023';
    END IF;
    _n.hobbies := trim(_cambios->>'hobbies');
  END IF;
  IF _cambios ? 'mascotas' THEN
    IF jsonb_typeof(_cambios->'mascotas') <> 'string' OR NOT (_opciones->'mascotas' ? (_cambios->>'mascotas')) THEN
      RAISE EXCEPTION 'Indica tu relación con las mascotas' USING ERRCODE = '22023';
    END IF;
    _n.mascotas := _cambios->>'mascotas';
  END IF;
  IF _cambios ? 'condiciones' THEN
    IF jsonb_typeof(_cambios->'condiciones') <> 'object' THEN
      RAISE EXCEPTION 'Condiciones no válidas' USING ERRCODE = '22023';
    END IF;
    -- Se cambian solo las que llegan: las demás (religión o política, si las hubiera) se quedan como están.
    FOR _clave, _c IN SELECT e.key, e.value FROM jsonb_each(_cambios->'condiciones') e LOOP
      _validas := _opciones->_clave;
      IF _validas IS NULL OR jsonb_typeof(_c) <> 'object' THEN
        RAISE EXCEPTION 'Condiciones no válidas' USING ERRCODE = '22023';
      ELSIF _c->>'importancia' = 'igual' THEN
        _n.condiciones := _n.condiciones || jsonb_build_object(_clave, '{"importancia": "igual", "acepta": []}'::jsonb);
      ELSIF coalesce(_c->>'importancia', '') NOT IN ('imprescindible', 'preferible') OR jsonb_typeof(_c->'acepta') IS DISTINCT FROM 'array' THEN
        RAISE EXCEPTION 'Condiciones no válidas' USING ERRCODE = '22023';
      -- Al menos una opción, todas de la lista, sin repetir y sin ser todas (eso es "me da igual").
      ELSIF NOT (_c->'acepta' <@ _validas)
         OR jsonb_array_length(_c->'acepta') NOT BETWEEN 1 AND jsonb_array_length(_validas) - 1
         OR (SELECT count(DISTINCT v) FROM jsonb_array_elements(_c->'acepta') v) < jsonb_array_length(_c->'acepta') THEN
        RAISE EXCEPTION 'Revisa lo que aceptas en tu pareja: %', _clave USING ERRCODE = '22023';
      ELSE
        _n.condiciones := _n.condiciones || jsonb_build_object(_clave, jsonb_build_object('importancia', _c->'importancia', 'acepta', _c->'acepta'));
      END IF;
    END LOOP;
  END IF;

  IF _n.zona IS DISTINCT FROM _p.zona THEN _cambiados := array_append(_cambiados, 'provincia'); END IF;
  IF _n.acepta_otras_zonas IS DISTINCT FROM _p.acepta_otras_zonas THEN _cambiados := array_append(_cambiados, 'otras provincias'); END IF;
  IF (_n.edad_min_busca, _n.edad_max_busca) IS DISTINCT FROM (_p.edad_min_busca, _p.edad_max_busca) THEN _cambiados := array_append(_cambiados, 'edad que busca'); END IF;
  IF _n.valores_importantes IS DISTINCT FROM _p.valores_importantes THEN _cambiados := array_append(_cambiados, 'valores'); END IF;
  IF _n.hobbies IS DISTINCT FROM _p.hobbies THEN _cambiados := array_append(_cambiados, 'aficiones'); END IF;
  IF _n.mascotas IS DISTINCT FROM _p.mascotas THEN _cambiados := array_append(_cambiados, 'mascotas'); END IF;
  IF _n.condiciones IS DISTINCT FROM _p.condiciones THEN _cambiados := array_append(_cambiados, 'condiciones de pareja'); END IF;
  IF cardinality(_cambiados) = 0 THEN
    RETURN _cambiados;
  END IF;

  -- Solo estas columnas: los triggers de plan y estado (T7.4) no saltan.
  UPDATE public.perfiles
  SET zona = _n.zona, acepta_otras_zonas = _n.acepta_otras_zonas, edad_min_busca = _n.edad_min_busca,
      edad_max_busca = _n.edad_max_busca, valores_importantes = _n.valores_importantes, hobbies = _n.hobbies,
      mascotas = _n.mascotas, condiciones = _n.condiciones
  WHERE id = _p.id;

  PERFORM public.perfil_cambiado_por_cliente(_p.id, array_to_string(_cambiados, ', '), true);
  INSERT INTO public.auditoria (user_id, accion, entidad, entidad_id, detalle)
  VALUES (auth.uid(), 'cliente_cambia_perfil', 'perfiles', _p.id, jsonb_build_object('campos', _cambiados));
  RETURN _cambiados;
END;
$$;

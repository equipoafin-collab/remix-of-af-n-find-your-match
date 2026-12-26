export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      accesos_cliente: {
        Row: {
          caduca_at: string
          created_at: string
          created_by: string | null
          id: string
          perfil_id: string
          token: string
          usado_at: string | null
        }
        ComputedFields: never
        Insert: {
          caduca_at?: string
          created_at?: string
          created_by?: string | null
          id?: string
          perfil_id: string
          token?: string
          usado_at?: string | null
        }
        Update: {
          caduca_at?: string
          created_at?: string
          created_by?: string | null
          id?: string
          perfil_id?: string
          token?: string
          usado_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "accesos_cliente_perfil_id_fkey"
            columns: ["perfil_id"]
            isOneToOne: false
            referencedRelation: "perfiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "accesos_cliente_perfil_id_fkey"
            columns: ["perfil_id"]
            isOneToOne: false
            referencedRelation: "v_clientes"
            referencedColumns: ["id"]
          },
        ]
      }
      accesos_panel_pendientes: {
        Row: {
          created_at: string
          email: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
        }
        Update: {
          created_at?: string
          email?: string
        }
        Relationships: []
      }
      alertas: {
        Row: {
          clave_unica: string | null
          created_at: string
          estado: Database["public"]["Enums"]["alerta_estado"]
          id: string
          match_id: string | null
          mensaje: string
          perfil_id: string | null
          resuelta_at: string | null
          severidad: Database["public"]["Enums"]["alerta_severidad"]
          sugerencia_id: string | null
          tipo: Database["public"]["Enums"]["alerta_tipo"]
        }
        ComputedFields: never
        Insert: {
          clave_unica?: string | null
          created_at?: string
          estado?: Database["public"]["Enums"]["alerta_estado"]
          id?: string
          match_id?: string | null
          mensaje: string
          perfil_id?: string | null
          resuelta_at?: string | null
          severidad?: Database["public"]["Enums"]["alerta_severidad"]
          sugerencia_id?: string | null
          tipo?: Database["public"]["Enums"]["alerta_tipo"]
        }
        Update: {
          clave_unica?: string | null
          created_at?: string
          estado?: Database["public"]["Enums"]["alerta_estado"]
          id?: string
          match_id?: string | null
          mensaje?: string
          perfil_id?: string | null
          resuelta_at?: string | null
          severidad?: Database["public"]["Enums"]["alerta_severidad"]
          sugerencia_id?: string | null
          tipo?: Database["public"]["Enums"]["alerta_tipo"]
        }
        Relationships: [
          {
            foreignKeyName: "alertas_match_id_fkey"
            columns: ["match_id"]
            isOneToOne: false
            referencedRelation: "matches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "alertas_perfil_id_fkey"
            columns: ["perfil_id"]
            isOneToOne: false
            referencedRelation: "perfiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "alertas_perfil_id_fkey"
            columns: ["perfil_id"]
            isOneToOne: false
            referencedRelation: "v_clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "alertas_sugerencia_id_fkey"
            columns: ["sugerencia_id"]
            isOneToOne: false
            referencedRelation: "match_sugerencias"
            referencedColumns: ["id"]
          },
        ]
      }
      auditoria: {
        Row: {
          accion: string
          created_at: string
          detalle: Json | null
          entidad: string
          entidad_id: string | null
          id: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          accion: string
          created_at?: string
          detalle?: Json | null
          entidad: string
          entidad_id?: string | null
          id?: string
          user_id?: string | null
        }
        Update: {
          accion?: string
          created_at?: string
          detalle?: Json | null
          entidad?: string
          entidad_id?: string | null
          id?: string
          user_id?: string | null
        }
        Relationships: []
      }
      cola_matching: {
        Row: {
          encolado_at: string
          motivo: string
          perfil_id: string
        }
        ComputedFields: never
        Insert: {
          encolado_at?: string
          motivo: string
          perfil_id: string
        }
        Update: {
          encolado_at?: string
          motivo?: string
          perfil_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "cola_matching_perfil_id_fkey"
            columns: ["perfil_id"]
            isOneToOne: true
            referencedRelation: "perfiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cola_matching_perfil_id_fkey"
            columns: ["perfil_id"]
            isOneToOne: true
            referencedRelation: "v_clientes"
            referencedColumns: ["id"]
          },
        ]
      }
      configuracion: {
        Row: {
          clave: string
          valor: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          clave: string
          valor: NonNullable<Json>
        }
        Update: {
          clave?: string
          valor?: NonNullable<Json>
        }
        Relationships: []
      }
      disc_results: {
        Row: {
          compatibility_tip_1: string | null
          compatibility_tip_2: string | null
          compatibility_tip_3: string | null
          conflict_style_1: string | null
          conflict_style_2: string | null
          consentimiento_at: string | null
          consentimiento_correos: boolean
          consentimiento_correos_at: string | null
          consentimiento_correos_version: string | null
          consentimiento_version: string | null
          created_at: string
          email: string
          fecha_nacimiento: string | null
          genero: string | null
          id: string
          love_language_1: string | null
          love_language_2: string | null
          love_language_3: string | null
          name: string
          pdf_path: string | null
          percent_c: number
          percent_d: number
          percent_i: number
          percent_s: number
          primary_style: string
          score_c: number
          score_d: number
          score_i: number
          score_s: number
          secondary_style: string
          strength_1: string | null
          strength_2: string | null
          strength_3: string | null
          telefono: string | null
          weakness_1: string | null
          weakness_2: string | null
          weakness_3: string | null
        }
        ComputedFields: never
        Insert: {
          compatibility_tip_1?: string | null
          compatibility_tip_2?: string | null
          compatibility_tip_3?: string | null
          conflict_style_1?: string | null
          conflict_style_2?: string | null
          consentimiento_at?: string | null
          consentimiento_correos?: boolean
          consentimiento_correos_at?: string | null
          consentimiento_correos_version?: string | null
          consentimiento_version?: string | null
          created_at?: string
          email: string
          fecha_nacimiento?: string | null
          genero?: string | null
          id?: string
          love_language_1?: string | null
          love_language_2?: string | null
          love_language_3?: string | null
          name: string
          pdf_path?: string | null
          percent_c?: number
          percent_d?: number
          percent_i?: number
          percent_s?: number
          primary_style: string
          score_c?: number
          score_d?: number
          score_i?: number
          score_s?: number
          secondary_style: string
          strength_1?: string | null
          strength_2?: string | null
          strength_3?: string | null
          telefono?: string | null
          weakness_1?: string | null
          weakness_2?: string | null
          weakness_3?: string | null
        }
        Update: {
          compatibility_tip_1?: string | null
          compatibility_tip_2?: string | null
          compatibility_tip_3?: string | null
          conflict_style_1?: string | null
          conflict_style_2?: string | null
          consentimiento_at?: string | null
          consentimiento_correos?: boolean
          consentimiento_correos_at?: string | null
          consentimiento_correos_version?: string | null
          consentimiento_version?: string | null
          created_at?: string
          email?: string
          fecha_nacimiento?: string | null
          genero?: string | null
          id?: string
          love_language_1?: string | null
          love_language_2?: string | null
          love_language_3?: string | null
          name?: string
          pdf_path?: string | null
          percent_c?: number
          percent_d?: number
          percent_i?: number
          percent_s?: number
          primary_style?: string
          score_c?: number
          score_d?: number
          score_i?: number
          score_s?: number
          secondary_style?: string
          strength_1?: string | null
          strength_2?: string | null
          strength_3?: string | null
          telefono?: string | null
          weakness_1?: string | null
          weakness_2?: string | null
          weakness_3?: string | null
        }
        Relationships: []
      }
      emails_enviados: {
        Row: {
          a_mano: boolean
          cita: number
          created_at: string
          enviado_at: string | null
          error: string | null
          estado: string
          fecha_sesion: string | null
          id: string
          match_id: string | null
          perfil_id: string
          sesion_id: string | null
          tipo: string
        }
        ComputedFields: never
        Insert: {
          a_mano?: boolean
          cita?: number
          created_at?: string
          enviado_at?: string | null
          error?: string | null
          estado?: string
          fecha_sesion?: string | null
          id?: string
          match_id?: string | null
          perfil_id: string
          sesion_id?: string | null
          tipo: string
        }
        Update: {
          a_mano?: boolean
          cita?: number
          created_at?: string
          enviado_at?: string | null
          error?: string | null
          estado?: string
          fecha_sesion?: string | null
          id?: string
          match_id?: string | null
          perfil_id?: string
          sesion_id?: string | null
          tipo?: string
        }
        Relationships: [
          {
            foreignKeyName: "emails_enviados_match_id_fkey"
            columns: ["match_id"]
            isOneToOne: false
            referencedRelation: "matches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "emails_enviados_perfil_id_fkey"
            columns: ["perfil_id"]
            isOneToOne: false
            referencedRelation: "perfiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "emails_enviados_perfil_id_fkey"
            columns: ["perfil_id"]
            isOneToOne: false
            referencedRelation: "v_clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "emails_enviados_sesion_id_fkey"
            columns: ["sesion_id"]
            isOneToOne: false
            referencedRelation: "sesiones"
            referencedColumns: ["id"]
          },
        ]
      }
      encuesta_envios: {
        Row: {
          created_at: string
          encuesta_id: string
          enviado_at: string | null
          error: string | null
          id: string
          perfil_disc_id: string
          tipo: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          encuesta_id: string
          enviado_at?: string | null
          error?: string | null
          id?: string
          perfil_disc_id: string
          tipo: string
        }
        Update: {
          created_at?: string
          encuesta_id?: string
          enviado_at?: string | null
          error?: string | null
          id?: string
          perfil_disc_id?: string
          tipo?: string
        }
        Relationships: [
          {
            foreignKeyName: "encuesta_envios_encuesta_id_fkey"
            columns: ["encuesta_id"]
            isOneToOne: false
            referencedRelation: "encuestas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "encuesta_envios_perfil_disc_id_fkey"
            columns: ["perfil_disc_id"]
            isOneToOne: false
            referencedRelation: "perfiles_disc"
            referencedColumns: ["id"]
          },
        ]
      }
      encuesta_pistas: {
        Row: {
          aprobada_at: string | null
          aprobada_por: string | null
          encuesta_id: string
          texto: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          aprobada_at?: string | null
          aprobada_por?: string | null
          encuesta_id: string
          texto: string
          updated_at?: string
        }
        Update: {
          aprobada_at?: string | null
          aprobada_por?: string | null
          encuesta_id?: string
          texto?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "encuesta_pistas_encuesta_id_fkey"
            columns: ["encuesta_id"]
            isOneToOne: true
            referencedRelation: "encuestas"
            referencedColumns: ["id"]
          },
        ]
      }
      encuesta_votos: {
        Row: {
          created_at: string
          encuesta_id: string
          genero: string
          id: string
          perfil_disc_id: string
          prediccion_chicas: number | null
          prediccion_chicos: number | null
          respuesta: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          encuesta_id: string
          genero: string
          id?: string
          perfil_disc_id: string
          prediccion_chicas?: number | null
          prediccion_chicos?: number | null
          respuesta: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          encuesta_id?: string
          genero?: string
          id?: string
          perfil_disc_id?: string
          prediccion_chicas?: number | null
          prediccion_chicos?: number | null
          respuesta?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "encuesta_votos_encuesta_id_fkey"
            columns: ["encuesta_id"]
            isOneToOne: false
            referencedRelation: "encuestas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "encuesta_votos_perfil_disc_id_fkey"
            columns: ["perfil_disc_id"]
            isOneToOne: false
            referencedRelation: "perfiles_disc"
            referencedColumns: ["id"]
          },
        ]
      }
      encuestas: {
        Row: {
          abre_at: string
          borrador: boolean
          cierra_at: string
          created_at: string
          created_by: string | null
          id: string
          opciones: string[]
          orden: number
          pregunta: string
          semana: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          abre_at: string
          borrador?: boolean
          cierra_at: string
          created_at?: string
          created_by?: string | null
          id?: string
          opciones: string[]
          orden?: number
          pregunta: string
          semana: string
          updated_at?: string
        }
        Update: {
          abre_at?: string
          borrador?: boolean
          cierra_at?: string
          created_at?: string
          created_by?: string | null
          id?: string
          opciones?: string[]
          orden?: number
          pregunta?: string
          semana?: string
          updated_at?: string
        }
        Relationships: []
      }
      enlaces_subida: {
        Row: {
          caduca_at: string
          created_at: string
          created_by: string | null
          id: string
          perfil_id: string
          token: string
        }
        ComputedFields: never
        Insert: {
          caduca_at?: string
          created_at?: string
          created_by?: string | null
          id?: string
          perfil_id: string
          token?: string
        }
        Update: {
          caduca_at?: string
          created_at?: string
          created_by?: string | null
          id?: string
          perfil_id?: string
          token?: string
        }
        Relationships: [
          {
            foreignKeyName: "enlaces_subida_perfil_id_fkey"
            columns: ["perfil_id"]
            isOneToOne: false
            referencedRelation: "perfiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "enlaces_subida_perfil_id_fkey"
            columns: ["perfil_id"]
            isOneToOne: false
            referencedRelation: "v_clientes"
            referencedColumns: ["id"]
          },
        ]
      }
      juego_dispositivos: {
        Row: {
          created_at: string
          jugador_id: string
          llave_hash: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          jugador_id: string
          llave_hash: string
        }
        Update: {
          created_at?: string
          jugador_id?: string
          llave_hash?: string
        }
        Relationships: [
          {
            foreignKeyName: "juego_dispositivos_jugador_id_fkey"
            columns: ["jugador_id"]
            isOneToOne: false
            referencedRelation: "juego_jugadores"
            referencedColumns: ["id"]
          },
        ]
      }
      juego_jugadores: {
        Row: {
          created_at: string
          email: string
          genero: string
          id: string
          mayor_edad_at: string
          novedades: boolean
          novedades_at: string | null
          perfil_disc_id: string
          privacidad_at: string
          privacidad_version: string
          telefono: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          genero: string
          id?: string
          mayor_edad_at?: string
          novedades?: boolean
          novedades_at?: string | null
          perfil_disc_id: string
          privacidad_at?: string
          privacidad_version: string
          telefono: string
        }
        Update: {
          created_at?: string
          email?: string
          genero?: string
          id?: string
          mayor_edad_at?: string
          novedades?: boolean
          novedades_at?: string | null
          perfil_disc_id?: string
          privacidad_at?: string
          privacidad_version?: string
          telefono?: string
        }
        Relationships: [
          {
            foreignKeyName: "juego_jugadores_perfil_disc_id_fkey"
            columns: ["perfil_disc_id"]
            isOneToOne: true
            referencedRelation: "perfiles_disc"
            referencedColumns: ["id"]
          },
        ]
      }
      match_sugerencias: {
        Row: {
          calculado_at: string
          candidato_id: string
          decidido_at: string | null
          desglose: NonNullable<Json>
          estado: Database["public"]["Enums"]["sugerencia_estado"]
          id: string
          motivo_decision: string | null
          motivos: string[]
          perfil_id: string
          riesgos: string[]
          score: number
          score_ia: number | null
          score_reglas: number
          version_algoritmo: string
        }
        ComputedFields: never
        Insert: {
          calculado_at?: string
          candidato_id: string
          decidido_at?: string | null
          desglose?: NonNullable<Json>
          estado?: Database["public"]["Enums"]["sugerencia_estado"]
          id?: string
          motivo_decision?: string | null
          motivos?: string[]
          perfil_id: string
          riesgos?: string[]
          score: number
          score_ia?: number | null
          score_reglas: number
          version_algoritmo: string
        }
        Update: {
          calculado_at?: string
          candidato_id?: string
          decidido_at?: string | null
          desglose?: NonNullable<Json>
          estado?: Database["public"]["Enums"]["sugerencia_estado"]
          id?: string
          motivo_decision?: string | null
          motivos?: string[]
          perfil_id?: string
          riesgos?: string[]
          score?: number
          score_ia?: number | null
          score_reglas?: number
          version_algoritmo?: string
        }
        Relationships: [
          {
            foreignKeyName: "match_sugerencias_candidato_id_fkey"
            columns: ["candidato_id"]
            isOneToOne: false
            referencedRelation: "perfiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "match_sugerencias_candidato_id_fkey"
            columns: ["candidato_id"]
            isOneToOne: false
            referencedRelation: "v_clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "match_sugerencias_perfil_id_fkey"
            columns: ["perfil_id"]
            isOneToOne: false
            referencedRelation: "perfiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "match_sugerencias_perfil_id_fkey"
            columns: ["perfil_id"]
            isOneToOne: false
            referencedRelation: "v_clientes"
            referencedColumns: ["id"]
          },
        ]
      }
      matches: {
        Row: {
          avisado_a_at: string | null
          avisado_b_at: string | null
          citas_anteriores: NonNullable<Json>
          created_at: string
          estado: Database["public"]["Enums"]["match_estado"]
          fecha_cita: string | null
          feedback_a: string | null
          feedback_a_cliente: boolean
          feedback_at: string | null
          feedback_b: string | null
          feedback_b_cliente: boolean
          id: string
          informe: Json | null
          informe_enviado_at: string | null
          llamado_a_at: string | null
          llamado_b_at: string | null
          lugar: string | null
          motivos_cliente: string[]
          perfil_a: string
          perfil_b: string
          presentado_at: string | null
          propuesta_franjas: string[]
          propuesta_lugar: string | null
          propuesta_por: string | null
          quiere_repetir_a: boolean | null
          quiere_repetir_b: boolean | null
          sugerencia_id: string | null
          valoracion_a: number | null
          valoracion_b: number | null
        }
        ComputedFields: never
        Insert: {
          avisado_a_at?: string | null
          avisado_b_at?: string | null
          citas_anteriores?: NonNullable<Json>
          created_at?: string
          estado?: Database["public"]["Enums"]["match_estado"]
          fecha_cita?: string | null
          feedback_a?: string | null
          feedback_a_cliente?: boolean
          feedback_at?: string | null
          feedback_b?: string | null
          feedback_b_cliente?: boolean
          id?: string
          informe?: Json | null
          informe_enviado_at?: string | null
          llamado_a_at?: string | null
          llamado_b_at?: string | null
          lugar?: string | null
          motivos_cliente?: string[]
          perfil_a: string
          perfil_b: string
          presentado_at?: string | null
          propuesta_franjas?: string[]
          propuesta_lugar?: string | null
          propuesta_por?: string | null
          quiere_repetir_a?: boolean | null
          quiere_repetir_b?: boolean | null
          sugerencia_id?: string | null
          valoracion_a?: number | null
          valoracion_b?: number | null
        }
        Update: {
          avisado_a_at?: string | null
          avisado_b_at?: string | null
          citas_anteriores?: NonNullable<Json>
          created_at?: string
          estado?: Database["public"]["Enums"]["match_estado"]
          fecha_cita?: string | null
          feedback_a?: string | null
          feedback_a_cliente?: boolean
          feedback_at?: string | null
          feedback_b?: string | null
          feedback_b_cliente?: boolean
          id?: string
          informe?: Json | null
          informe_enviado_at?: string | null
          llamado_a_at?: string | null
          llamado_b_at?: string | null
          lugar?: string | null
          motivos_cliente?: string[]
          perfil_a?: string
          perfil_b?: string
          presentado_at?: string | null
          propuesta_franjas?: string[]
          propuesta_lugar?: string | null
          propuesta_por?: string | null
          quiere_repetir_a?: boolean | null
          quiere_repetir_b?: boolean | null
          sugerencia_id?: string | null
          valoracion_a?: number | null
          valoracion_b?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "matches_perfil_a_fkey"
            columns: ["perfil_a"]
            isOneToOne: false
            referencedRelation: "perfiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "matches_perfil_a_fkey"
            columns: ["perfil_a"]
            isOneToOne: false
            referencedRelation: "v_clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "matches_perfil_b_fkey"
            columns: ["perfil_b"]
            isOneToOne: false
            referencedRelation: "perfiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "matches_perfil_b_fkey"
            columns: ["perfil_b"]
            isOneToOne: false
            referencedRelation: "v_clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "matches_sugerencia_id_fkey"
            columns: ["sugerencia_id"]
            isOneToOne: false
            referencedRelation: "match_sugerencias"
            referencedColumns: ["id"]
          },
        ]
      }
      notas_privadas: {
        Row: {
          automatica: boolean
          contenido: string
          created_at: string
          created_by: string | null
          id: string
          perfil_id: string
          sesion_id: string | null
        }
        ComputedFields: never
        Insert: {
          automatica?: boolean
          contenido: string
          created_at?: string
          created_by?: string | null
          id?: string
          perfil_id: string
          sesion_id?: string | null
        }
        Update: {
          automatica?: boolean
          contenido?: string
          created_at?: string
          created_by?: string | null
          id?: string
          perfil_id?: string
          sesion_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "notas_privadas_perfil_id_fkey"
            columns: ["perfil_id"]
            isOneToOne: false
            referencedRelation: "perfiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notas_privadas_perfil_id_fkey"
            columns: ["perfil_id"]
            isOneToOne: false
            referencedRelation: "v_clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notas_privadas_sesion_id_fkey"
            columns: ["sesion_id"]
            isOneToOne: false
            referencedRelation: "sesiones"
            referencedColumns: ["id"]
          },
        ]
      }
      pagos: {
        Row: {
          caduca_at: string | null
          created_at: string
          email: string
          enlace_pago: string | null
          estado: Database["public"]["Enums"]["pago_estado"]
          fecha: string
          id: string
          importe: number | null
          meses: number | null
          nombre_completo: string
          notas: string | null
          origen: Database["public"]["Enums"]["pago_origen"]
          pagado_at: string | null
          perfil_id: string | null
          perfil_previsto: string | null
          perfil_suprimido_at: string | null
          plan: Database["public"]["Enums"]["plan_tipo"]
          stripe_checkout_id: string | null
          stripe_payment_intent: string | null
          telefono: string | null
        }
        ComputedFields: never
        Insert: {
          caduca_at?: string | null
          created_at?: string
          email: string
          enlace_pago?: string | null
          estado?: Database["public"]["Enums"]["pago_estado"]
          fecha?: string
          id?: string
          importe?: number | null
          meses?: number | null
          nombre_completo: string
          notas?: string | null
          origen?: Database["public"]["Enums"]["pago_origen"]
          pagado_at?: string | null
          perfil_id?: string | null
          perfil_previsto?: string | null
          perfil_suprimido_at?: string | null
          plan: Database["public"]["Enums"]["plan_tipo"]
          stripe_checkout_id?: string | null
          stripe_payment_intent?: string | null
          telefono?: string | null
        }
        Update: {
          caduca_at?: string | null
          created_at?: string
          email?: string
          enlace_pago?: string | null
          estado?: Database["public"]["Enums"]["pago_estado"]
          fecha?: string
          id?: string
          importe?: number | null
          meses?: number | null
          nombre_completo?: string
          notas?: string | null
          origen?: Database["public"]["Enums"]["pago_origen"]
          pagado_at?: string | null
          perfil_id?: string | null
          perfil_previsto?: string | null
          perfil_suprimido_at?: string | null
          plan?: Database["public"]["Enums"]["plan_tipo"]
          stripe_checkout_id?: string | null
          stripe_payment_intent?: string | null
          telefono?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "pagos_perfil_id_fkey"
            columns: ["perfil_id"]
            isOneToOne: false
            referencedRelation: "perfiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pagos_perfil_id_fkey"
            columns: ["perfil_id"]
            isOneToOne: false
            referencedRelation: "v_clientes"
            referencedColumns: ["id"]
          },
        ]
      }
      perfil_aprendizaje: {
        Row: {
          actualizado_at: string
          ajustes_pesos: NonNullable<Json>
          perfil_id: string
          preferencias: NonNullable<Json>
          resumen_contexto: string | null
        }
        ComputedFields: never
        Insert: {
          actualizado_at?: string
          ajustes_pesos?: NonNullable<Json>
          perfil_id: string
          preferencias?: NonNullable<Json>
          resumen_contexto?: string | null
        }
        Update: {
          actualizado_at?: string
          ajustes_pesos?: NonNullable<Json>
          perfil_id?: string
          preferencias?: NonNullable<Json>
          resumen_contexto?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "perfil_aprendizaje_perfil_id_fkey"
            columns: ["perfil_id"]
            isOneToOne: true
            referencedRelation: "perfiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "perfil_aprendizaje_perfil_id_fkey"
            columns: ["perfil_id"]
            isOneToOne: true
            referencedRelation: "v_clientes"
            referencedColumns: ["id"]
          },
        ]
      }
      perfiles: {
        Row: {
          acepta_otras_zonas: boolean
          alcohol: string | null
          ambicion_profesional: number
          aprendizaje_ultima_relacion: string
          busca_genero: string | null
          ciudad: string
          condiciones: NonNullable<Json>
          conflicto: string[] | null
          consentimiento_at: string | null
          consentimiento_version: string | null
          created_at: string
          desea_casarse: string | null
          deseo_familia: number
          disc_perfil: string | null
          disc_previo: boolean
          disc_respuestas: Json | null
          disc_result_id: string | null
          edad: number
          edad_max_busca: number | null
          edad_min_busca: number | null
          email: string | null
          estado_cambiado_at: string
          estado_cliente: Database["public"]["Enums"]["estado_cliente"]
          estatura: number | null
          estilo_vestir: string | null
          estilo_vestir_pareja: string | null
          estilo_vida_activo: number
          fin_de_semana: string | null
          foto_url: string | null
          genero: string | null
          hijos: string
          hobbies: string | null
          id: string
          ideologia: string | null
          importa_politica: boolean | null
          importa_religion: boolean | null
          importa_vestir: boolean | null
          mascotas: string | null
          mostrar_en_propuestas: boolean
          mostrar_en_propuestas_at: string | null
          necesidad_independencia: number
          nivel_social: number
          nombre_completo: string
          peso: number | null
          plan: Database["public"]["Enums"]["plan_tipo"] | null
          plan_fin: string | null
          plan_inicio: string | null
          politica_pareja: string | null
          relacion_sana: string
          religion: string | null
          religion_pareja: string | null
          revisado: boolean
          sentirse_querido: string[] | null
          sesiones_contratadas: number
          tabaco: string
          tatuajes_pareja: string | null
          telefono: string | null
          tiene_tatuajes: boolean | null
          tipo_relacion: string
          ultimo_seguimiento_at: string | null
          user_id: string | null
          valores_importantes: string[]
          vida_en_10_anios: string
          video_presentacion_path: string | null
          zona: string | null
        }
        ComputedFields: never
        Insert: {
          acepta_otras_zonas?: boolean
          alcohol?: string | null
          ambicion_profesional: number
          aprendizaje_ultima_relacion: string
          busca_genero?: string | null
          ciudad: string
          condiciones?: NonNullable<Json>
          conflicto?: string[] | null
          consentimiento_at?: string | null
          consentimiento_version?: string | null
          created_at?: string
          desea_casarse?: string | null
          deseo_familia: number
          disc_perfil?: string | null
          disc_previo?: boolean
          disc_respuestas?: Json | null
          disc_result_id?: string | null
          edad: number
          edad_max_busca?: number | null
          edad_min_busca?: number | null
          email?: string | null
          estado_cambiado_at?: string
          estado_cliente?: Database["public"]["Enums"]["estado_cliente"]
          estatura?: number | null
          estilo_vestir?: string | null
          estilo_vestir_pareja?: string | null
          estilo_vida_activo: number
          fin_de_semana?: string | null
          foto_url?: string | null
          genero?: string | null
          hijos: string
          hobbies?: string | null
          id?: string
          ideologia?: string | null
          importa_politica?: boolean | null
          importa_religion?: boolean | null
          importa_vestir?: boolean | null
          mascotas?: string | null
          mostrar_en_propuestas?: boolean
          mostrar_en_propuestas_at?: string | null
          necesidad_independencia: number
          nivel_social: number
          nombre_completo: string
          peso?: number | null
          plan?: Database["public"]["Enums"]["plan_tipo"] | null
          plan_fin?: string | null
          plan_inicio?: string | null
          politica_pareja?: string | null
          relacion_sana: string
          religion?: string | null
          religion_pareja?: string | null
          revisado?: boolean
          sentirse_querido?: string[] | null
          sesiones_contratadas?: number
          tabaco: string
          tatuajes_pareja?: string | null
          telefono?: string | null
          tiene_tatuajes?: boolean | null
          tipo_relacion: string
          ultimo_seguimiento_at?: string | null
          user_id?: string | null
          valores_importantes?: string[]
          vida_en_10_anios: string
          video_presentacion_path?: string | null
          zona?: string | null
        }
        Update: {
          acepta_otras_zonas?: boolean
          alcohol?: string | null
          ambicion_profesional?: number
          aprendizaje_ultima_relacion?: string
          busca_genero?: string | null
          ciudad?: string
          condiciones?: NonNullable<Json>
          conflicto?: string[] | null
          consentimiento_at?: string | null
          consentimiento_version?: string | null
          created_at?: string
          desea_casarse?: string | null
          deseo_familia?: number
          disc_perfil?: string | null
          disc_previo?: boolean
          disc_respuestas?: Json | null
          disc_result_id?: string | null
          edad?: number
          edad_max_busca?: number | null
          edad_min_busca?: number | null
          email?: string | null
          estado_cambiado_at?: string
          estado_cliente?: Database["public"]["Enums"]["estado_cliente"]
          estatura?: number | null
          estilo_vestir?: string | null
          estilo_vestir_pareja?: string | null
          estilo_vida_activo?: number
          fin_de_semana?: string | null
          foto_url?: string | null
          genero?: string | null
          hijos?: string
          hobbies?: string | null
          id?: string
          ideologia?: string | null
          importa_politica?: boolean | null
          importa_religion?: boolean | null
          importa_vestir?: boolean | null
          mascotas?: string | null
          mostrar_en_propuestas?: boolean
          mostrar_en_propuestas_at?: string | null
          necesidad_independencia?: number
          nivel_social?: number
          nombre_completo?: string
          peso?: number | null
          plan?: Database["public"]["Enums"]["plan_tipo"] | null
          plan_fin?: string | null
          plan_inicio?: string | null
          politica_pareja?: string | null
          relacion_sana?: string
          religion?: string | null
          religion_pareja?: string | null
          revisado?: boolean
          sentirse_querido?: string[] | null
          sesiones_contratadas?: number
          tabaco?: string
          tatuajes_pareja?: string | null
          telefono?: string | null
          tiene_tatuajes?: boolean | null
          tipo_relacion?: string
          ultimo_seguimiento_at?: string | null
          user_id?: string | null
          valores_importantes?: string[]
          vida_en_10_anios?: string
          video_presentacion_path?: string | null
          zona?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "perfiles_disc_result_id_fkey"
            columns: ["disc_result_id"]
            isOneToOne: false
            referencedRelation: "disc_results"
            referencedColumns: ["id"]
          },
        ]
      }
      perfiles_disc: {
        Row: {
          baja_token: string
          borrado_solicitado_at: string | null
          consentimiento_correos: boolean
          consentimiento_correos_at: string | null
          consentimiento_correos_retirado_at: string | null
          consentimiento_correos_version: string | null
          consentimiento_datos_at: string | null
          consentimiento_datos_version: string | null
          created_at: string
          disc_result_id: string | null
          email: string
          fecha_nacimiento: string | null
          genero: string | null
          id: string
          nombre: string | null
          resultados_correo_retirado_at: string | null
          updated_at: string
          user_id: string | null
          verificado_at: string | null
        }
        ComputedFields: never
        Insert: {
          baja_token?: string
          borrado_solicitado_at?: string | null
          consentimiento_correos?: boolean
          consentimiento_correos_at?: string | null
          consentimiento_correos_retirado_at?: string | null
          consentimiento_correos_version?: string | null
          consentimiento_datos_at?: string | null
          consentimiento_datos_version?: string | null
          created_at?: string
          disc_result_id?: string | null
          email: string
          fecha_nacimiento?: string | null
          genero?: string | null
          id?: string
          nombre?: string | null
          resultados_correo_retirado_at?: string | null
          updated_at?: string
          user_id?: string | null
          verificado_at?: string | null
        }
        Update: {
          baja_token?: string
          borrado_solicitado_at?: string | null
          consentimiento_correos?: boolean
          consentimiento_correos_at?: string | null
          consentimiento_correos_retirado_at?: string | null
          consentimiento_correos_version?: string | null
          consentimiento_datos_at?: string | null
          consentimiento_datos_version?: string | null
          created_at?: string
          disc_result_id?: string | null
          email?: string
          fecha_nacimiento?: string | null
          genero?: string | null
          id?: string
          nombre?: string | null
          resultados_correo_retirado_at?: string | null
          updated_at?: string
          user_id?: string | null
          verificado_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "perfiles_disc_disc_result_id_fkey"
            columns: ["disc_result_id"]
            isOneToOne: false
            referencedRelation: "disc_results"
            referencedColumns: ["id"]
          },
        ]
      }
      propuestas_rondas: {
        Row: {
          caduca_at: string
          candidatos: string[]
          created_by: string | null
          de_ejemplo: boolean
          ejemplos: Json | null
          elegido_ejemplo: string | null
          elegido_id: string | null
          enviada_at: string
          estado: string
          frases: NonNullable<Json>
          id: string
          motivo: string | null
          ninguno: boolean
          perfil_id: string
          respondida_at: string | null
          ronda_visible: {
            acepta_otras_zonas: boolean
            alcohol: string | null
            ambicion_profesional: number
            aprendizaje_ultima_relacion: string
            busca_genero: string | null
            ciudad: string
            condiciones: NonNullable<Json>
            conflicto: string[] | null
            consentimiento_at: string | null
            consentimiento_version: string | null
            created_at: string
            desea_casarse: string | null
            deseo_familia: number
            disc_perfil: string | null
            disc_previo: boolean
            disc_respuestas: Json | null
            disc_result_id: string | null
            edad: number
            edad_max_busca: number | null
            edad_min_busca: number | null
            email: string | null
            estado_cambiado_at: string
            estado_cliente: Database["public"]["Enums"]["estado_cliente"]
            estatura: number | null
            estilo_vestir: string | null
            estilo_vestir_pareja: string | null
            estilo_vida_activo: number
            fin_de_semana: string | null
            foto_url: string | null
            genero: string | null
            hijos: string
            hobbies: string | null
            id: string
            ideologia: string | null
            importa_politica: boolean | null
            importa_religion: boolean | null
            importa_vestir: boolean | null
            mascotas: string | null
            mostrar_en_propuestas: boolean
            mostrar_en_propuestas_at: string | null
            necesidad_independencia: number
            nivel_social: number
            nombre_completo: string
            peso: number | null
            plan: Database["public"]["Enums"]["plan_tipo"] | null
            plan_fin: string | null
            plan_inicio: string | null
            politica_pareja: string | null
            relacion_sana: string
            religion: string | null
            religion_pareja: string | null
            revisado: boolean
            sentirse_querido: string[] | null
            sesiones_contratadas: number
            tabaco: string
            tatuajes_pareja: string | null
            telefono: string | null
            tiene_tatuajes: boolean | null
            tipo_relacion: string
            ultimo_seguimiento_at: string | null
            user_id: string | null
            valores_importantes: string[]
            vida_en_10_anios: string
            video_presentacion_path: string | null
            zona: string | null
          } | null
        }
        ComputedFields: "ronda_visible"
        Insert: {
          caduca_at?: string
          candidatos: string[]
          created_by?: string | null
          de_ejemplo?: boolean
          ejemplos?: Json | null
          elegido_ejemplo?: string | null
          elegido_id?: string | null
          enviada_at?: string
          estado?: string
          frases?: NonNullable<Json>
          id?: string
          motivo?: string | null
          ninguno?: boolean
          perfil_id: string
          respondida_at?: string | null
        }
        Update: {
          caduca_at?: string
          candidatos?: string[]
          created_by?: string | null
          de_ejemplo?: boolean
          ejemplos?: Json | null
          elegido_ejemplo?: string | null
          elegido_id?: string | null
          enviada_at?: string
          estado?: string
          frases?: NonNullable<Json>
          id?: string
          motivo?: string | null
          ninguno?: boolean
          perfil_id?: string
          respondida_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "propuestas_rondas_elegido_id_fkey"
            columns: ["elegido_id"]
            isOneToOne: false
            referencedRelation: "perfiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "propuestas_rondas_elegido_id_fkey"
            columns: ["elegido_id"]
            isOneToOne: false
            referencedRelation: "v_clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "propuestas_rondas_perfil_id_fkey"
            columns: ["perfil_id"]
            isOneToOne: false
            referencedRelation: "perfiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "propuestas_rondas_perfil_id_fkey"
            columns: ["perfil_id"]
            isOneToOne: false
            referencedRelation: "v_clientes"
            referencedColumns: ["id"]
          },
        ]
      }
      quiz_jugadores: {
        Row: {
          aciertos: number
          genero: string
          intentos: number
          jugadas: number
          partida_id: string
          perfil_disc_id: string
          visto_at: string
        }
        ComputedFields: never
        Insert: {
          aciertos?: number
          genero: string
          intentos?: number
          jugadas?: number
          partida_id: string
          perfil_disc_id: string
          visto_at?: string
        }
        Update: {
          aciertos?: number
          genero?: string
          intentos?: number
          jugadas?: number
          partida_id?: string
          perfil_disc_id?: string
          visto_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "quiz_jugadores_partida_id_fkey"
            columns: ["partida_id"]
            isOneToOne: false
            referencedRelation: "quiz_partidas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quiz_jugadores_perfil_disc_id_fkey"
            columns: ["perfil_disc_id"]
            isOneToOne: false
            referencedRelation: "perfiles_disc"
            referencedColumns: ["id"]
          },
        ]
      }
      quiz_partidas: {
        Row: {
          aciertos_chicas: number
          aciertos_chicos: number
          created_at: string
          empezada_at: string | null
          estado: string
          ganador: string | null
          id: string
          intentos_chicas: number
          intentos_chicos: number
          pregunta_actual: number
          pregunta_fin: string | null
          pregunta_inicio: string | null
          preguntas: NonNullable<Json>
          rondas: NonNullable<Json>
          terminada_at: string | null
        }
        ComputedFields: never
        Insert: {
          aciertos_chicas?: number
          aciertos_chicos?: number
          created_at?: string
          empezada_at?: string | null
          estado?: string
          ganador?: string | null
          id?: string
          intentos_chicas?: number
          intentos_chicos?: number
          pregunta_actual?: number
          pregunta_fin?: string | null
          pregunta_inicio?: string | null
          preguntas?: NonNullable<Json>
          rondas?: NonNullable<Json>
          terminada_at?: string | null
        }
        Update: {
          aciertos_chicas?: number
          aciertos_chicos?: number
          created_at?: string
          empezada_at?: string | null
          estado?: string
          ganador?: string | null
          id?: string
          intentos_chicas?: number
          intentos_chicos?: number
          pregunta_actual?: number
          pregunta_fin?: string | null
          pregunta_inicio?: string | null
          preguntas?: NonNullable<Json>
          rondas?: NonNullable<Json>
          terminada_at?: string | null
        }
        Relationships: []
      }
      quiz_preguntas: {
        Row: {
          opciones: string[]
          orden: number
          pregunta: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          opciones: string[]
          orden: number
          pregunta: string
          updated_at?: string
        }
        Update: {
          opciones?: string[]
          orden?: number
          pregunta?: string
          updated_at?: string
        }
        Relationships: []
      }
      quiz_respuestas: {
        Row: {
          created_at: string
          genero: string
          partida_id: string
          perfil_disc_id: string
          pregunta: number
          respuesta: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          genero: string
          partida_id: string
          perfil_disc_id: string
          pregunta: number
          respuesta: number
        }
        Update: {
          created_at?: string
          genero?: string
          partida_id?: string
          perfil_disc_id?: string
          pregunta?: number
          respuesta?: number
        }
        Relationships: [
          {
            foreignKeyName: "quiz_respuestas_partida_id_fkey"
            columns: ["partida_id"]
            isOneToOne: false
            referencedRelation: "quiz_partidas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quiz_respuestas_perfil_disc_id_fkey"
            columns: ["perfil_disc_id"]
            isOneToOne: false
            referencedRelation: "perfiles_disc"
            referencedColumns: ["id"]
          },
        ]
      }
      resumenes_generales: {
        Row: {
          huella: string
          perfil_id: string
          resumen: NonNullable<Json>
          revisado: boolean
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          huella: string
          perfil_id: string
          resumen: NonNullable<Json>
          revisado?: boolean
          updated_at?: string
        }
        Update: {
          huella?: string
          perfil_id?: string
          resumen?: NonNullable<Json>
          revisado?: boolean
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "resumenes_generales_perfil_id_fkey"
            columns: ["perfil_id"]
            isOneToOne: true
            referencedRelation: "perfiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "resumenes_generales_perfil_id_fkey"
            columns: ["perfil_id"]
            isOneToOne: true
            referencedRelation: "v_clientes"
            referencedColumns: ["id"]
          },
        ]
      }
      secretos_internos: {
        Row: {
          clave: string
          valor: string
        }
        ComputedFields: never
        Insert: {
          clave: string
          valor: string
        }
        Update: {
          clave?: string
          valor?: string
        }
        Relationships: []
      }
      sesiones: {
        Row: {
          created_at: string
          duracion_min: number
          estado: Database["public"]["Enums"]["sesion_estado"]
          fecha_hora: string
          id: string
          notas_brutas: string | null
          perfil_id: string
          reserva_uid: string | null
          resumen_estado: Database["public"]["Enums"]["resumen_estado"]
          resumen_ia: Json | null
          resumen_revisado_at: string | null
          tipo: Database["public"]["Enums"]["sesion_tipo"]
          video_path: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          duracion_min?: number
          estado?: Database["public"]["Enums"]["sesion_estado"]
          fecha_hora: string
          id?: string
          notas_brutas?: string | null
          perfil_id: string
          reserva_uid?: string | null
          resumen_estado?: Database["public"]["Enums"]["resumen_estado"]
          resumen_ia?: Json | null
          resumen_revisado_at?: string | null
          tipo?: Database["public"]["Enums"]["sesion_tipo"]
          video_path?: string | null
        }
        Update: {
          created_at?: string
          duracion_min?: number
          estado?: Database["public"]["Enums"]["sesion_estado"]
          fecha_hora?: string
          id?: string
          notas_brutas?: string | null
          perfil_id?: string
          reserva_uid?: string | null
          resumen_estado?: Database["public"]["Enums"]["resumen_estado"]
          resumen_ia?: Json | null
          resumen_revisado_at?: string | null
          tipo?: Database["public"]["Enums"]["sesion_tipo"]
          video_path?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "sesiones_perfil_id_fkey"
            columns: ["perfil_id"]
            isOneToOne: false
            referencedRelation: "perfiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sesiones_perfil_id_fkey"
            columns: ["perfil_id"]
            isOneToOne: false
            referencedRelation: "v_clientes"
            referencedColumns: ["id"]
          },
        ]
      }
      tareas: {
        Row: {
          clave_unica: string | null
          completada_at: string | null
          created_at: string
          descripcion: string | null
          estado: Database["public"]["Enums"]["tarea_estado"]
          id: string
          match_id: string | null
          origen: Database["public"]["Enums"]["tarea_origen"]
          perfil_id: string
          tipo: Database["public"]["Enums"]["tarea_tipo"]
          titulo: string
          vence_at: string | null
        }
        ComputedFields: never
        Insert: {
          clave_unica?: string | null
          completada_at?: string | null
          created_at?: string
          descripcion?: string | null
          estado?: Database["public"]["Enums"]["tarea_estado"]
          id?: string
          match_id?: string | null
          origen?: Database["public"]["Enums"]["tarea_origen"]
          perfil_id: string
          tipo?: Database["public"]["Enums"]["tarea_tipo"]
          titulo: string
          vence_at?: string | null
        }
        Update: {
          clave_unica?: string | null
          completada_at?: string | null
          created_at?: string
          descripcion?: string | null
          estado?: Database["public"]["Enums"]["tarea_estado"]
          id?: string
          match_id?: string | null
          origen?: Database["public"]["Enums"]["tarea_origen"]
          perfil_id?: string
          tipo?: Database["public"]["Enums"]["tarea_tipo"]
          titulo?: string
          vence_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "tareas_match_id_fkey"
            columns: ["match_id"]
            isOneToOne: false
            referencedRelation: "matches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tareas_perfil_id_fkey"
            columns: ["perfil_id"]
            isOneToOne: false
            referencedRelation: "perfiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tareas_perfil_id_fkey"
            columns: ["perfil_id"]
            isOneToOne: false
            referencedRelation: "v_clientes"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      v_automatizaciones: {
        Row: {
          clase: string | null
          clave: string | null
          match_id: string | null
          perfil_id: string | null
          severidad: string | null
          texto: string | null
          tipo: string | null
        }
        ComputedFields: never
        Relationships: []
      }
      v_clientes: {
        Row: {
          acepta_otras_zonas: boolean | null
          alcohol: string | null
          alertas_abiertas: number | null
          ambicion_profesional: number | null
          aprendizaje_ultima_relacion: string | null
          busca_genero: string | null
          ciudad: string | null
          con_area: boolean | null
          condiciones: Json | null
          conflicto: string[] | null
          consentimiento_at: string | null
          consentimiento_version: string | null
          created_at: string | null
          desea_casarse: string | null
          deseo_familia: number | null
          disc_perfil: string | null
          disc_previo: boolean | null
          disc_respuestas: Json | null
          disc_result_id: string | null
          edad: number | null
          edad_max_busca: number | null
          edad_min_busca: number | null
          email: string | null
          estado_cambiado_at: string | null
          estado_cliente: Database["public"]["Enums"]["estado_cliente"] | null
          estatura: number | null
          estilo_vestir: string | null
          estilo_vestir_pareja: string | null
          estilo_vida_activo: number | null
          fin_de_semana: string | null
          foto_url: string | null
          genero: string | null
          hijos: string | null
          hobbies: string | null
          id: string | null
          ideologia: string | null
          importa_politica: boolean | null
          importa_religion: boolean | null
          importa_vestir: boolean | null
          mascotas: string | null
          matches_abiertos: number | null
          mostrar_en_propuestas: boolean | null
          mostrar_en_propuestas_at: string | null
          necesidad_independencia: number | null
          nivel_social: number | null
          nombre_completo: string | null
          peso: number | null
          plan: Database["public"]["Enums"]["plan_tipo"] | null
          plan_fin: string | null
          plan_inicio: string | null
          politica_pareja: string | null
          proxima_cita: string | null
          relacion_sana: string | null
          religion: string | null
          religion_pareja: string | null
          revisado: boolean | null
          sentirse_querido: string[] | null
          sesiones_contratadas: number | null
          sesiones_pendientes: number | null
          sesiones_realizadas: number | null
          sugerencias_pendientes: number | null
          tabaco: string | null
          tareas_pendientes: number | null
          tatuajes_pareja: string | null
          telefono: string | null
          tiene_tatuajes: boolean | null
          tipo_relacion: string | null
          ultimo_seguimiento_at: string | null
          user_id: string | null
          valores_importantes: string[] | null
          vida_en_10_anios: string | null
          video_presentacion_path: string | null
          zona: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "perfiles_disc_result_id_fkey"
            columns: ["disc_result_id"]
            isOneToOne: false
            referencedRelation: "disc_results"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Functions: {
      aceptar_cita: {
        Args: { _franja: string; _match_id: string }
        Returns: undefined
      }
      aceptar_repetir_cita: { Args: { _match_id: string }; Returns: undefined }
      actualizar_mi_perfil: { Args: { _cambios: Json }; Returns: string[] }
      anotar_lectura: {
        Args: { _accion: string; _perfil_ids: string[] }
        Returns: undefined
      }
      baja_correos: { Args: { _token: string }; Returns: boolean }
      baja_resultados: { Args: { _token: string }; Returns: boolean }
      borrar_encuesta: { Args: { _id: string }; Returns: undefined }
      buscar_notas: { Args: { _texto: string }; Returns: Json }
      cambiar_estado_cliente: {
        Args: {
          _motivo?: string
          _nuevo_estado: Database["public"]["Enums"]["estado_cliente"]
          _perfil_id: string
        }
        Returns: undefined
      }
      completar_mi_perfil_disc: {
        Args: { _fecha_nacimiento?: string; _genero?: string }
        Returns: undefined
      }
      confirmar_pago_stripe: {
        Args: { _checkout_id: string; _payment_intent: string }
        Returns: Json
      }
      dashboard_resumen: { Args: Record<PropertyKey, never>; Returns: Json }
      dejar_feedback: {
        Args: {
          _comentario: string
          _match_id: string
          _quiere_repetir: boolean
          _valoracion: number
        }
        Returns: undefined
      }
      encuesta_calculo: {
        Args: { _encuesta_id: string }
        Returns: {
          ac: number
          ao: number
          nc: number
          no_: number
          pc: number[]
          po: number[]
          rc: number[]
          ro: number[]
          top_c: number[]
          top_o: number[]
        }[]
      }
      encuesta_correos_resumen: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      encuesta_mi_voto: {
        Args: { _encuesta_id: string; _perfil_disc_id: string }
        Returns: Json
      }
      encuesta_minimo_respuestas: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      encuesta_porcentajes: { Args: { _recuento: number[] }; Returns: number[] }
      encuestas_admin: { Args: Record<PropertyKey, never>; Returns: Json }
      estado_automatizaciones: {
        Args: Record<PropertyKey, never>
        Returns: {
          activa: boolean
          detalle: string
          programacion: string
          resultado: string
          tarea: string
          ultima_ejecucion: string
        }[]
      }
      evaluar_automatizaciones: { Args: { _perfil_id?: string }; Returns: Json }
      guardar_encuesta: {
        Args: {
          _id: string
          _opciones: string[]
          _pregunta: string
          _semana: string
        }
        Returns: string
      }
      guardar_pista: {
        Args: { _aprobada: boolean; _encuesta_id: string; _texto: string }
        Returns: undefined
      }
      guardar_reto: {
        Args: { _preguntas: Json; _semana: string }
        Returns: undefined
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      juego_anotar_voto: {
        Args: {
          _encuesta_id: string
          _j: Omit<
            Database["public"]["Tables"]["juego_jugadores"]["Row"],
            Database["public"]["Tables"]["juego_jugadores"]["ComputedFields"]
          >
          _prediccion: number
          _respuesta: number
        }
        Returns: undefined
      }
      juego_dispositivo: { Args: { _llave: string }; Returns: string }
      juego_guardar: {
        Args: {
          _email: string
          _encuesta_id: string
          _genero: string
          _mayor_edad: boolean
          _novedades: boolean
          _prediccion: number
          _privacidad: boolean
          _privacidad_version: string
          _respuesta: number
          _telefono: string
        }
        Returns: string
      }
      juego_guardar_reto: {
        Args: {
          _email: string
          _genero: string
          _mayor_edad: boolean
          _novedades: boolean
          _privacidad: boolean
          _privacidad_version: string
          _telefono: string
          _votos: Json
        }
        Returns: string
      }
      juego_resultado_por_correo: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      juego_votar: {
        Args: {
          _encuesta_id: string
          _llave: string
          _prediccion: number
          _respuesta: number
        }
        Returns: undefined
      }
      juego_votar_reto: {
        Args: { _llave: string; _votos: Json }
        Returns: undefined
      }
      leer_notas: {
        Args: { _perfil_id: string }
        Returns: {
          automatica: boolean
          contenido: string
          created_at: string
          created_by: string | null
          id: string
          perfil_id: string
          sesion_id: string | null
        }[]
        SetofOptions: {
          from: "*"
          to: "notas_privadas"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      leer_resumen_general: {
        Args: { _perfil_id: string }
        Returns: {
          huella: string
          perfil_id: string
          resumen: NonNullable<Json>
          revisado: boolean
          updated_at: string
        }[]
        SetofOptions: {
          from: "*"
          to: "resumenes_generales"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      leer_sesiones: {
        Args: { _perfil_id: string }
        Returns: {
          created_at: string
          duracion_min: number
          estado: Database["public"]["Enums"]["sesion_estado"]
          fecha_hora: string
          id: string
          notas_brutas: string | null
          perfil_id: string
          reserva_uid: string | null
          resumen_estado: Database["public"]["Enums"]["resumen_estado"]
          resumen_ia: Json | null
          resumen_revisado_at: string | null
          tipo: Database["public"]["Enums"]["sesion_tipo"]
          video_path: string | null
        }[]
        SetofOptions: {
          from: "*"
          to: "sesiones"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      match_para_agendar: {
        Args: { _match_id: string; _perfil_id: string }
        Returns: {
          avisado_a_at: string | null
          avisado_b_at: string | null
          citas_anteriores: NonNullable<Json>
          created_at: string
          estado: Database["public"]["Enums"]["match_estado"]
          fecha_cita: string | null
          feedback_a: string | null
          feedback_a_cliente: boolean
          feedback_at: string | null
          feedback_b: string | null
          feedback_b_cliente: boolean
          id: string
          informe: Json | null
          informe_enviado_at: string | null
          llamado_a_at: string | null
          llamado_b_at: string | null
          lugar: string | null
          motivos_cliente: string[]
          perfil_a: string
          perfil_b: string
          presentado_at: string | null
          propuesta_franjas: string[]
          propuesta_lugar: string | null
          propuesta_por: string | null
          quiere_repetir_a: boolean | null
          quiere_repetir_b: boolean | null
          sugerencia_id: string | null
          valoracion_a: number | null
          valoracion_b: number | null
        }
        SetofOptions: {
          from: "*"
          to: "matches"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      mi_area: { Args: Record<PropertyKey, never>; Returns: Json }
      mi_encuesta: { Args: Record<PropertyKey, never>; Returns: Json }
      mi_historial_encuestas: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      mi_perfil: { Args: Record<PropertyKey, never>; Returns: Json }
      mi_perfil_disc: { Args: Record<PropertyKey, never>; Returns: Json }
      mi_perfil_id: { Args: Record<PropertyKey, never>; Returns: string }
      mi_quiz: { Args: { _entrar?: boolean }; Returns: Json }
      mi_ronda: { Args: Record<PropertyKey, never>; Returns: Json }
      mis_citas: { Args: Record<PropertyKey, never>; Returns: Json }
      mis_matches: { Args: Record<PropertyKey, never>; Returns: Json }
      mis_partidas_quiz: { Args: Record<PropertyKey, never>; Returns: Json }
      pedir_a_psicologa: { Args: { _tipo: string }; Returns: boolean }
      pedir_renovacion: { Args: Record<PropertyKey, never>; Returns: boolean }
      perfil_cambiado_por_cliente: {
        Args: { _matching: boolean; _perfil_id: string; _que: string }
        Returns: undefined
      }
      perfil_tiene_area: { Args: { _perfil_id: string }; Returns: boolean }
      proponer_cita: {
        Args: { _franjas: string[]; _lugar: string; _match_id: string }
        Returns: undefined
      }
      puede_ver_foto: { Args: { _ruta: string }; Returns: boolean }
      quiz_admin: { Args: Record<PropertyKey, never>; Returns: Json }
      quiz_cerrar_pregunta: { Args: { _partida: string }; Returns: undefined }
      quiz_empezar: { Args: Record<PropertyKey, never>; Returns: undefined }
      quiz_finalizar: { Args: { _partida: string }; Returns: undefined }
      quiz_minimo_por_equipo: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      quiz_porcentaje: {
        Args: { _aciertos: number; _intentos: number }
        Returns: number
      }
      quiz_publicado: { Args: Record<PropertyKey, never>; Returns: boolean }
      quiz_publicar: { Args: { _publicado: boolean }; Returns: undefined }
      quiz_responder: { Args: { _respuesta: number }; Returns: undefined }
      quiz_siguiente: { Args: Record<PropertyKey, never>; Returns: undefined }
      quiz_terminar: { Args: Record<PropertyKey, never>; Returns: undefined }
      quiz_vista: { Args: { _partida: string; _perfil: string }; Returns: Json }
      reembolsar_pago_stripe: {
        Args: { _payment_intent: string }
        Returns: Json
      }
      registrar_auditoria: {
        Args: { _accion: string; _entidad: string; _entidad_id?: string }
        Returns: undefined
      }
      registrar_lecturas: {
        Args: { _accion: string; _perfil_ids: string[] }
        Returns: undefined
      }
      registrar_reserva_cal: {
        Args: {
          _accion: string
          _duracion: number
          _email: string
          _inicio: string
          _nombre: string
          _uid: string
          _uid_anterior: string
        }
        Returns: Json
      }
      reservar_envios_encuesta: {
        Args: { _encuesta_id: string; _tipo: string }
        Returns: {
          baja_token: string
          email: string
          envio_id: string
          nombre: string
        }[]
      }
      reservar_resultados_juego: {
        Args: { _encuesta_id: string }
        Returns: {
          baja_token: string
          email: string
          envio_id: string
          nombre: string
          voto: Json
        }[]
      }
      reservar_resultados_reto: {
        Args: { _encuesta_id: string }
        Returns: {
          baja_token: string
          email: string
          envio_id: string
          genero: string
          nombre: string
          votos: Json
        }[]
      }
      responder_ronda: {
        Args: { _elegido: string; _motivo: string; _ronda_id: string }
        Returns: undefined
      }
      resultado_encuesta: { Args: { _encuesta_id: string }; Returns: Json }
      retirar_permiso_correos: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      reto_validar: { Args: { _votos: Json }; Returns: undefined }
      ronda_visible: {
        Args: {
          _ronda: Omit<
            Database["public"]["Tables"]["propuestas_rondas"]["Row"],
            Database["public"]["Tables"]["propuestas_rondas"]["ComputedFields"]
          >
        }
        Returns: {
          acepta_otras_zonas: boolean
          alcohol: string | null
          ambicion_profesional: number
          aprendizaje_ultima_relacion: string
          busca_genero: string | null
          ciudad: string
          condiciones: NonNullable<Json>
          conflicto: string[] | null
          consentimiento_at: string | null
          consentimiento_version: string | null
          created_at: string
          desea_casarse: string | null
          deseo_familia: number
          disc_perfil: string | null
          disc_previo: boolean
          disc_respuestas: Json | null
          disc_result_id: string | null
          edad: number
          edad_max_busca: number | null
          edad_min_busca: number | null
          email: string | null
          estado_cambiado_at: string
          estado_cliente: Database["public"]["Enums"]["estado_cliente"]
          estatura: number | null
          estilo_vestir: string | null
          estilo_vestir_pareja: string | null
          estilo_vida_activo: number
          fin_de_semana: string | null
          foto_url: string | null
          genero: string | null
          hijos: string
          hobbies: string | null
          id: string
          ideologia: string | null
          importa_politica: boolean | null
          importa_religion: boolean | null
          importa_vestir: boolean | null
          mascotas: string | null
          mostrar_en_propuestas: boolean
          mostrar_en_propuestas_at: string | null
          necesidad_independencia: number
          nivel_social: number
          nombre_completo: string
          peso: number | null
          plan: Database["public"]["Enums"]["plan_tipo"] | null
          plan_fin: string | null
          plan_inicio: string | null
          politica_pareja: string | null
          relacion_sana: string
          religion: string | null
          religion_pareja: string | null
          revisado: boolean
          sentirse_querido: string[] | null
          sesiones_contratadas: number
          tabaco: string
          tatuajes_pareja: string | null
          telefono: string | null
          tiene_tatuajes: boolean | null
          tipo_relacion: string
          ultimo_seguimiento_at: string | null
          user_id: string | null
          valores_importantes: string[]
          vida_en_10_anios: string
          video_presentacion_path: string | null
          zona: string | null
        }[]
        SetofOptions: {
          from: "propuestas_rondas"
          to: "perfiles"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      sesion_por_enlace_de_correo: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      solicitar_borrado_datos: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      suprimir_cliente: { Args: { _perfil_id: string }; Returns: Json }
      tiene_area: { Args: Record<PropertyKey, never>; Returns: boolean }
      usuario_por_email: { Args: { _email: string }; Returns: string }
      votar_encuesta: {
        Args: {
          _encuesta_id: string
          _prediccion_chicas?: number
          _prediccion_chicos?: number
          _respuesta: number
        }
        Returns: undefined
      }
      votar_reto: { Args: { _votos: Json }; Returns: undefined }
    }
    Enums: {
      alerta_estado: "abierta" | "vista" | "resuelta"
      alerta_severidad: "info" | "aviso" | "urgente"
      alerta_tipo:
        | "informe_pendiente"
        | "feedback_pendiente"
        | "pocas_sesiones"
        | "plan_terminado"
        | "nuevo_compatible"
        | "sin_seguimiento"
        | "otra"
      app_role: "admin" | "user"
      estado_cliente: "activo" | "pausado" | "baja" | "finalizado"
      match_estado:
        | "propuesto"
        | "informe_enviado"
        | "cita_agendada"
        | "cita_realizada"
        | "feedback_registrado"
        | "continuan"
        | "cerrado"
      pago_estado: "pendiente" | "pagado" | "caducado" | "reembolsado"
      pago_origen: "manual" | "stripe"
      plan_tipo: "esencial" | "premium"
      resumen_estado: "sin_generar" | "borrador" | "revisado"
      sesion_estado: "programada" | "realizada" | "cancelada" | "no_asistio"
      sesion_tipo: "primera" | "seguimiento"
      sugerencia_estado: "pendiente" | "aceptada" | "rechazada" | "caducada"
      tarea_estado: "pendiente" | "completada" | "cancelada"
      tarea_origen: "auto" | "manual"
      tarea_tipo:
        | "enviar_informe"
        | "registrar_feedback"
        | "revisar_resumen"
        | "seguimiento"
        | "renovacion_plan"
        | "manual"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      alerta_estado: ["abierta", "vista", "resuelta"],
      alerta_severidad: ["info", "aviso", "urgente"],
      alerta_tipo: [
        "informe_pendiente",
        "feedback_pendiente",
        "pocas_sesiones",
        "plan_terminado",
        "nuevo_compatible",
        "sin_seguimiento",
        "otra",
      ],
      app_role: ["admin", "user"],
      estado_cliente: ["activo", "pausado", "baja", "finalizado"],
      match_estado: [
        "propuesto",
        "informe_enviado",
        "cita_agendada",
        "cita_realizada",
        "feedback_registrado",
        "continuan",
        "cerrado",
      ],
      pago_estado: ["pendiente", "pagado", "caducado", "reembolsado"],
      pago_origen: ["manual", "stripe"],
      plan_tipo: ["esencial", "premium"],
      resumen_estado: ["sin_generar", "borrador", "revisado"],
      sesion_estado: ["programada", "realizada", "cancelada", "no_asistio"],
      sesion_tipo: ["primera", "seguimiento"],
      sugerencia_estado: ["pendiente", "aceptada", "rechazada", "caducada"],
      tarea_estado: ["pendiente", "completada", "cancelada"],
      tarea_origen: ["auto", "manual"],
      tarea_tipo: [
        "enviar_informe",
        "registrar_feedback",
        "revisar_resumen",
        "seguimiento",
        "renovacion_plan",
        "manual",
      ],
    },
  },
} as const

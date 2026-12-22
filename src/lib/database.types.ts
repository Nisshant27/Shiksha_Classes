
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "graphql_public": {
          Tables: {
            [_ in never]: never
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "graphql":
{ Args: { "extensions"?: Json,"operationName"?: string,"query"?: string,"variables"?: Json }; Returns: Json
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        },"public": {
          Tables: {
            "admins": {
                  Row: {
                    "name": string,"phone": string
                  }
                  ComputedFields: never
                  Insert: {
                    "name": string,"phone": string
                  }
                  Update: {
                    "name"?: string,"phone"?: string
                  }
                  Relationships: [
                    
                  ]
                },"attendance": {
                  Row: {
                    "batch_id": string,"date": string,"present": boolean,"student_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "batch_id": string,"date": string,"present": boolean,"student_id": string
                  }
                  Update: {
                    "batch_id"?: string,"date"?: string,"present"?: boolean,"student_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "attendance_batch_id_fkey"
      columns: ["batch_id"]
isOneToOne: false
      referencedRelation: "batches"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "attendance_student_id_fkey"
      columns: ["student_id"]
isOneToOne: false
      referencedRelation: "students"
      referencedColumns: ["id"]
    }
                  ]
                },"batch_sessions": {
                  Row: {
                    "batch_id": string,"ends_at": string,"id": string,"starts_at": string,"subject": string,"weekday": number
                  }
                  ComputedFields: never
                  Insert: {
                    "batch_id": string,"ends_at": string,"id"?: string,"starts_at": string,"subject"?: string,"weekday": number
                  }
                  Update: {
                    "batch_id"?: string,"ends_at"?: string,"id"?: string,"starts_at"?: string,"subject"?: string,"weekday"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "batch_sessions_batch_id_fkey"
      columns: ["batch_id"]
isOneToOne: false
      referencedRelation: "batches"
      referencedColumns: ["id"]
    }
                  ]
                },"batches": {
                  Row: {
                    "active": boolean,"class_level": number,"created_at": string,"id": string,"monthly_fee": number,"name": string
                  }
                  ComputedFields: never
                  Insert: {
                    "active"?: boolean,"class_level": number,"created_at"?: string,"id"?: string,"monthly_fee"?: number,"name": string
                  }
                  Update: {
                    "active"?: boolean,"class_level"?: number,"created_at"?: string,"id"?: string,"monthly_fee"?: number,"name"?: string
                  }
                  Relationships: [
                    
                  ]
                },"enquiries": {
                  Row: {
                    "class_level": number | null,"created_at": string,"id": string,"message": string,"name": string,"phone": string,"status": string
                  }
                  ComputedFields: never
                  Insert: {
                    "class_level"?: number | null,"created_at"?: string,"id"?: string,"message"?: string,"name": string,"phone": string,"status"?: string
                  }
                  Update: {
                    "class_level"?: number | null,"created_at"?: string,"id"?: string,"message"?: string,"name"?: string,"phone"?: string,"status"?: string
                  }
                  Relationships: [
                    
                  ]
                },"fee_dues": {
                  Row: {
                    "amount": number,"created_at": string,"due_date": string,"id": string,"month": string,"student_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "amount": number,"created_at"?: string,"due_date": string,"id"?: string,"month": string,"student_id": string
                  }
                  Update: {
                    "amount"?: number,"created_at"?: string,"due_date"?: string,"id"?: string,"month"?: string,"student_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "fee_dues_student_id_fkey"
      columns: ["student_id"]
isOneToOne: false
      referencedRelation: "students"
      referencedColumns: ["id"]
    }
                  ]
                },"guardians": {
                  Row: {
                    "id": string,"name": string,"phone": string,"position": number,"student_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "id"?: string,"name"?: string,"phone": string,"position"?: number,"student_id": string
                  }
                  Update: {
                    "id"?: string,"name"?: string,"phone"?: string,"position"?: number,"student_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "guardians_student_id_fkey"
      columns: ["student_id"]
isOneToOne: false
      referencedRelation: "students"
      referencedColumns: ["id"]
    }
                  ]
                },"marks": {
                  Row: {
                    "absent": boolean,"remark": string,"score": number | null,"student_id": string,"test_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "absent"?: boolean,"remark"?: string,"score"?: number | null,"student_id": string,"test_id": string
                  }
                  Update: {
                    "absent"?: boolean,"remark"?: string,"score"?: number | null,"student_id"?: string,"test_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "marks_student_id_fkey"
      columns: ["student_id"]
isOneToOne: false
      referencedRelation: "students"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "marks_test_id_fkey"
      columns: ["test_id"]
isOneToOne: false
      referencedRelation: "tests"
      referencedColumns: ["id"]
    }
                  ]
                },"materials": {
                  Row: {
                    "batch_id": string | null,"class_level": number | null,"created_at": string,"description": string,"due_on": string | null,"file_name": string | null,"file_path": string | null,"file_size": number | null,"id": string,"kind": string,"link_url": string | null,"subject": string,"title": string
                  }
                  ComputedFields: never
                  Insert: {
                    "batch_id"?: string | null,"class_level"?: number | null,"created_at"?: string,"description"?: string,"due_on"?: string | null,"file_name"?: string | null,"file_path"?: string | null,"file_size"?: number | null,"id"?: string,"kind": string,"link_url"?: string | null,"subject"?: string,"title": string
                  }
                  Update: {
                    "batch_id"?: string | null,"class_level"?: number | null,"created_at"?: string,"description"?: string,"due_on"?: string | null,"file_name"?: string | null,"file_path"?: string | null,"file_size"?: number | null,"id"?: string,"kind"?: string,"link_url"?: string | null,"subject"?: string,"title"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "materials_batch_id_fkey"
      columns: ["batch_id"]
isOneToOne: false
      referencedRelation: "batches"
      referencedColumns: ["id"]
    }
                  ]
                },"message_log": {
                  Row: {
                    "opened_at": string,"student_id": string,"topic": string
                  }
                  ComputedFields: never
                  Insert: {
                    "opened_at"?: string,"student_id": string,"topic": string
                  }
                  Update: {
                    "opened_at"?: string,"student_id"?: string,"topic"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "message_log_student_id_fkey"
      columns: ["student_id"]
isOneToOne: false
      referencedRelation: "students"
      referencedColumns: ["id"]
    }
                  ]
                },"notices": {
                  Row: {
                    "batch_id": string | null,"body": string,"created_at": string,"ends_on": string | null,"id": string,"kind": string,"starts_on": string | null,"title": string
                  }
                  ComputedFields: never
                  Insert: {
                    "batch_id"?: string | null,"body"?: string,"created_at"?: string,"ends_on"?: string | null,"id"?: string,"kind": string,"starts_on"?: string | null,"title": string
                  }
                  Update: {
                    "batch_id"?: string | null,"body"?: string,"created_at"?: string,"ends_on"?: string | null,"id"?: string,"kind"?: string,"starts_on"?: string | null,"title"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "notices_batch_id_fkey"
      columns: ["batch_id"]
isOneToOne: false
      referencedRelation: "batches"
      referencedColumns: ["id"]
    }
                  ]
                },"payments": {
                  Row: {
                    "amount": number,"created_at": string,"due_id": string,"id": string,"method": string,"note": string,"paid_on": string,"receipt_no": number,"voided_at": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "amount": number,"created_at"?: string,"due_id": string,"id"?: string,"method": string,"note"?: string,"paid_on": string,"receipt_no"?: never,"voided_at"?: string | null
                  }
                  Update: {
                    "amount"?: number,"created_at"?: string,"due_id"?: string,"id"?: string,"method"?: string,"note"?: string,"paid_on"?: string,"receipt_no"?: never,"voided_at"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "payments_due_id_fkey"
      columns: ["due_id"]
isOneToOne: false
      referencedRelation: "fee_dues"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "payments_due_id_fkey"
      columns: ["due_id"]
isOneToOne: false
      referencedRelation: "fee_status"
      referencedColumns: ["id"]
    }
                  ]
                },"settings": {
                  Row: {
                    "about": string,"address": string,"email": string,"fee_due_day": number,"id": boolean,"phone": string,"subjects": (string)[],"tagline": string
                  }
                  ComputedFields: never
                  Insert: {
                    "about"?: string,"address"?: string,"email"?: string,"fee_due_day"?: number,"id"?: boolean,"phone"?: string,"subjects"?: (string)[],"tagline"?: string
                  }
                  Update: {
                    "about"?: string,"address"?: string,"email"?: string,"fee_due_day"?: number,"id"?: boolean,"phone"?: string,"subjects"?: (string)[],"tagline"?: string
                  }
                  Relationships: [
                    
                  ]
                },"students": {
                  Row: {
                    "active": boolean,"batch_id": string,"class_level": number,"created_at": string,"id": string,"joined_on": string,"monthly_fee": number | null,"name": string,"school": string,"subjects": (string)[]
                  }
                  ComputedFields: never
                  Insert: {
                    "active"?: boolean,"batch_id": string,"class_level": number,"created_at"?: string,"id"?: string,"joined_on"?: string,"monthly_fee"?: number | null,"name": string,"school"?: string,"subjects"?: (string)[]
                  }
                  Update: {
                    "active"?: boolean,"batch_id"?: string,"class_level"?: number,"created_at"?: string,"id"?: string,"joined_on"?: string,"monthly_fee"?: number | null,"name"?: string,"school"?: string,"subjects"?: (string)[]
                  }
                  Relationships: [
                    {
      foreignKeyName: "students_batch_id_fkey"
      columns: ["batch_id"]
isOneToOne: false
      referencedRelation: "batches"
      referencedColumns: ["id"]
    }
                  ]
                },"tests": {
                  Row: {
                    "batch_id": string,"created_at": string,"held_on": string,"id": string,"max_marks": number,"subject": string,"title": string
                  }
                  ComputedFields: never
                  Insert: {
                    "batch_id": string,"created_at"?: string,"held_on": string,"id"?: string,"max_marks": number,"subject": string,"title": string
                  }
                  Update: {
                    "batch_id"?: string,"created_at"?: string,"held_on"?: string,"id"?: string,"max_marks"?: number,"subject"?: string,"title"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "tests_batch_id_fkey"
      columns: ["batch_id"]
isOneToOne: false
      referencedRelation: "batches"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Views: {
            "fee_status": {
                  Row: {
                    "amount": number,"balance": number | null,"due_date": string,"id": string,"month": string,"paid": number,"status": string | null,"student_id": string
                  }
                  ComputedFields: never
                  Relationships: [
                    {
      foreignKeyName: "fee_dues_student_id_fkey"
      columns: ["student_id"]
isOneToOne: false
      referencedRelation: "students"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Functions: {
            "admin_dashboard":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"am_i_admin":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"cancel_payment":
{ Args: { "p_payment_id": string }; Returns: undefined
                           },
"clear_attendance":
{ Args: { "p_batch_id": string,"p_date": string }; Returns: undefined
                           },
"create_dues":
{ Args: { "p_due_date": string,"p_month": string }; Returns: number
                           },
"hook_before_user_created":
{ Args: { "event": Json }; Returns: Json
                           },
"import_students":
{ Args: { "p_rows": Json }; Returns: Json
                           },
"record_payment":
{ Args: { "p_amount": number,"p_due_id": string,"p_method": string,"p_note"?: string,"p_paid_on": string }; Returns: number
                           },
"save_attendance":
{ Args: { "p_absent": (string)[],"p_batch_id": string,"p_date": string }; Returns: number
                           },
"save_student":
{ Args: { "p": Json }; Returns: string
                           },
"submit_enquiry":
{ Args: { "p_class_level": number,"p_message": string,"p_name": string,"p_phone": string }; Returns: undefined
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
      Row: infer R
    }
    ? R
    : never
  : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
  ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
  : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "graphql_public": {
          Enums: {
            
          }
        },"public": {
          Enums: {
            
          }
        }
} as const

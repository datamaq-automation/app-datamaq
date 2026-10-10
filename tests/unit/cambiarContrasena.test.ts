import { describe, expect, it } from 'vitest'
import {
  CambiarContraseñaRequestSchema,
  CambiarContraseñaConfirmSchema,
} from '@/features/perfil/schemas/cambiarContrasena'

describe('Cambiar Contraseña Schemas', () => {
  describe('CambiarContraseñaRequestSchema', () => {
    it('acepta contraseña actual válida con el nombre que espera el backend', () => {
      const data = { password_actual: 'mipassword123' }
      const result = CambiarContraseñaRequestSchema.parse(data)
      expect(result.password_actual).toBe('mipassword123')
    })

    it('rechaza contraseña actual vacía', () => {
      const data = { password_actual: '' }
      expect(() => CambiarContraseñaRequestSchema.parse(data)).toThrow()
    })
  })

  describe('CambiarContraseñaConfirmSchema', () => {
    it('acepta código válido y contraseñas coincidentes', () => {
      const data = {
        codigo: '1234',
        password_nueva: 'NuevaPassword123',
        password_nueva_confirm: 'NuevaPassword123',
      }
      const result = CambiarContraseñaConfirmSchema.parse(data)
      expect(result.codigo).toBe('1234')
    })

    it('rechaza código que no es 4 dígitos', () => {
      const data = {
        codigo: '123',
        password_nueva: 'NuevaPassword123',
        password_nueva_confirm: 'NuevaPassword123',
      }
      expect(() => CambiarContraseñaConfirmSchema.parse(data)).toThrow()
    })

    it('rechaza código con caracteres no numéricos', () => {
      const data = {
        codigo: '12ab',
        password_nueva: 'NuevaPassword123',
        password_nueva_confirm: 'NuevaPassword123',
      }
      expect(() => CambiarContraseñaConfirmSchema.parse(data)).toThrow()
    })

    it('rechaza contraseña menor a 8 caracteres', () => {
      const data = {
        codigo: '1234',
        password_nueva: 'Short1A',
        password_nueva_confirm: 'Short1A',
      }
      expect(() => CambiarContraseñaConfirmSchema.parse(data)).toThrow()
    })

    it('rechaza contraseña sin mayúscula', () => {
      const data = {
        codigo: '1234',
        password_nueva: 'newpassword123',
        password_nueva_confirm: 'newpassword123',
      }
      expect(() => CambiarContraseñaConfirmSchema.parse(data)).toThrow()
    })

    it('rechaza contraseña sin minúscula', () => {
      const data = {
        codigo: '1234',
        password_nueva: 'NEWPASSWORD123',
        password_nueva_confirm: 'NEWPASSWORD123',
      }
      expect(() => CambiarContraseñaConfirmSchema.parse(data)).toThrow()
    })

    it('rechaza contraseña sin número', () => {
      const data = {
        codigo: '1234',
        password_nueva: 'NewPasswordABC',
        password_nueva_confirm: 'NewPasswordABC',
      }
      expect(() => CambiarContraseñaConfirmSchema.parse(data)).toThrow()
    })

    it('rechaza contraseñas que no coinciden', () => {
      const data = {
        codigo: '1234',
        password_nueva: 'NuevaPassword123',
        password_nueva_confirm: 'OtraPassword456',
      }
      expect(() => CambiarContraseñaConfirmSchema.parse(data)).toThrow()
    })
  })
})

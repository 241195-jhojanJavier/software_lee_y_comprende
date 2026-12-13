import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { Component, EnvironmentProviders, Provider } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { ConexionService } from '../app/services/core/conexion.service';
import { SesionService } from '../app/services/core/sesion.service';
import { Rol } from '../app/services/models/dominio.model';

@Component({ template: '' })
export class PaginaVacia {}

export function proveedoresBase(): (Provider | EnvironmentProviders)[] {
  return [
    provideHttpClient(),
    provideHttpClientTesting(),
    provideRouter([{ path: '**', component: PaginaVacia }], withComponentInputBinding()),
  ];
}

/** Configura TestBed en modo simulado (sin backend) con almacenamiento limpio. */
export function configurarModoSimulado(providers: (Provider | EnvironmentProviders)[] = []): void {
  localStorage.clear();
  TestBed.configureTestingModule({ providers: [...proveedoresBase(), ...providers] });
  TestBed.inject(ConexionService).activarModoSimulado();
}

export function iniciarSesion(rol: Rol, usuarioId = 1): void {
  TestBed.inject(SesionService).iniciar({
    token: `token-${rol}`,
    rol,
    nombre: rol === 'DOCENTE' ? 'Docente' : 'Ana Quispe Mamani',
    usuarioId,
  });
}

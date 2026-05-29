import { DataTypes, Model, Sequelize } from 'sequelize';
import sequelize from '../config/database';
import { CalendarioFestivo } from './CalendarioFestivo';

// ============================================================================
// MODELO: Empleado
// ============================================================================
export class Empleado extends Model<any, any> {
  public id!: number;
  public nombre!: string;
  public cedula_rut!: string;
  public rol!: 'Supervisor' | 'Guarda';
  public estado!: 'Activo' | 'Inactivo' | 'Suspendido';
  public fecha_contratacion!: Date;
  public celular?: string | null;
  public readonly createdAt!: Date;
  public readonly updatedAt!: Date;
}

Empleado.init(
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    nombre: {
      type: DataTypes.STRING(150),
      allowNull: false
    },
    cedula_rut: {
      type: DataTypes.STRING(20),
      unique: true,
      allowNull: false
    },
    rol: {
      type: DataTypes.ENUM('Supervisor', 'Guarda'),
      allowNull: false
    },
    estado: {
      type: DataTypes.ENUM('Activo', 'Inactivo', 'Suspendido'),
      defaultValue: 'Activo'
    },
    fecha_contratacion: {
      type: DataTypes.DATE,
      allowNull: false
    },
    celular: {
      type: DataTypes.STRING(20),
      allowNull: true
    }
  },
  {
    sequelize,
    tableName: 'empleados',
    timestamps: true,
    createdAt: false,
    updatedAt: 'fecha_actualizacion',
    underscored: true
  }
);

// ============================================================================
// MODELO: PuestoTrabajo
// ============================================================================
export class PuestoTrabajo extends Model<any, any> {
  public id!: number;
  public nombre_cliente!: string;
  public direccion!: string;
  public ciudad!: string;
  public telefono_contacto?: string;
  public estado!: string;
  public requiere_supervisor!: boolean;
  public cobertura_24h!: boolean;
  public readonly createdAt!: Date;
  public readonly updatedAt!: Date;
}

PuestoTrabajo.init(
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    nombre_cliente: {
      type: DataTypes.STRING(200),
      unique: true,
      allowNull: false
    },
    direccion: {
      type: DataTypes.STRING(300),
      allowNull: false
    },
    ciudad: {
      type: DataTypes.STRING(100)
    },
    telefono_contacto: {
      type: DataTypes.STRING(20)
    },
    estado: {
      type: DataTypes.ENUM('Activo', 'Inactivo', 'Suspendido'),
      defaultValue: 'Activo'
    },
    requiere_supervisor: {
      type: DataTypes.BOOLEAN,
      defaultValue: true
    },
    cobertura_24h: {
      type: DataTypes.BOOLEAN,
      defaultValue: true
    }
  },
  {
    sequelize,
    tableName: 'puestos_trabajo',
    timestamps: true,
    createdAt: false,
    updatedAt: 'fecha_actualizacion',
    underscored: true
  }
);

// ============================================================================
// MODELO: CatalogoTurno
// ============================================================================
export class CatalogoTurno extends Model<any, any> {
  public id!: number;
  public codigo!: 'D' | 'N' | 'L';
  public hora_inicio!: string;
  public hora_fin!: string;
  public total_horas!: number;
}

CatalogoTurno.init(
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    codigo: {
      type: DataTypes.ENUM('D', 'N', 'L'),
      unique: true,
      allowNull: false
    },
    hora_inicio: {
      type: DataTypes.TIME,
      allowNull: false
    },
    hora_fin: {
      type: DataTypes.TIME,
      allowNull: false
    },
    total_horas: {
      type: DataTypes.INTEGER,
      allowNull: false
    },
    descripcion: {
      type: DataTypes.STRING(255)
    },
    estado: {
      type: DataTypes.ENUM('Activo', 'Inactivo'),
      defaultValue: 'Activo'
    }
  },
  {
    sequelize,
    tableName: 'catalogo_turnos',
    timestamps: false
  }
);

// ============================================================================
// MODELO: UsuarioSistema
// ============================================================================
export class UsuarioSistema extends Model<any, any> {
  public id!: number;
  public empleado_id!: number;
  public email!: string;
  public password_hash!: string;
  public rol_acceso!: 'Admin' | 'Supervisor' | 'Guarda';
  public estado!: string;
  public readonly createdAt!: Date;
  public readonly updatedAt!: Date;
}

UsuarioSistema.init(
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    empleado_id: {
      type: DataTypes.INTEGER,
      unique: true,
      allowNull: false,
      references: {
        model: Empleado,
        key: 'id'
      }
    },
    email: {
      type: DataTypes.STRING(150),
      unique: true,
      allowNull: false
    },
    password_hash: {
      type: DataTypes.STRING(255),
      allowNull: false
    },
    rol_acceso: {
      type: DataTypes.ENUM('Admin', 'Supervisor', 'Guarda'),
      allowNull: false
    },
    estado: {
      type: DataTypes.ENUM('Activo', 'Inactivo', 'Bloqueado'),
      defaultValue: 'Activo'
    },
    ultimo_acceso: {
      type: DataTypes.DATE
    }
  },
  {
    sequelize,
    tableName: 'usuarios_sistema',
    timestamps: true,
    createdAt: 'fecha_creacion',
    updatedAt: 'fecha_actualizacion',
    underscored: true
  }
);

// ============================================================================
// MODELO: AsignacionCuadrante
// ============================================================================
export class AsignacionCuadrante extends Model<any, any> {
  public id!: number;
  public empleado_id!: number;
  public puesto_id!: number;
  public fecha!: Date;
  public turno_id!: number;
  public usuario_modifico_id?: number;
  public observaciones?: string;
  public estado_cuadrante!: 'Borrador' | 'Publicado' | 'Cancelado';
  public readonly createdAt!: Date;
  public readonly updatedAt!: Date;
}

AsignacionCuadrante.init(
  {
    id: {
      type: DataTypes.BIGINT,
      primaryKey: true,
      autoIncrement: true
    },
    empleado_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: Empleado,
        key: 'id'
      }
    },
    puesto_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: PuestoTrabajo,
        key: 'id'
      }
    },
    fecha: {
      type: DataTypes.DATE,
      allowNull: false
    },
    turno_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: CatalogoTurno,
        key: 'id'
      }
    },
    usuario_modifico_id: {
      type: DataTypes.INTEGER,
      references: {
        model: UsuarioSistema,
        key: 'id'
      }
    },
    estado_cuadrante: {
      type: DataTypes.ENUM('Borrador', 'Publicado', 'Cancelado'),
      defaultValue: 'Borrador'
    },
    observaciones: {
      type: DataTypes.TEXT
    }
  },
  {
    sequelize,
    tableName: 'asignacion_cuadrante',
    timestamps: true,
    createdAt: 'fecha_creacion',
    updatedAt: 'fecha_actualizacion',
    underscored: true
  }
);

// ============================================================================
// MODELO: EmpleadoPuestoAutorizado (4FN)
// ============================================================================
export class EmpleadoPuestoAutorizado extends Model<any, any> {
  public empleado_id!: number;
  public puesto_id!: number;
  public fecha_autorizacion!: Date;
  public fecha_termino?: Date | null;
  public estado!: 'Autorizado' | 'Revocado';
}

EmpleadoPuestoAutorizado.init(
  {
    empleado_id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      allowNull: false,
      references: { model: Empleado, key: 'id' }
    },
    puesto_id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      allowNull: false,
      references: { model: PuestoTrabajo, key: 'id' }
    },
    fecha_autorizacion: {
      type: DataTypes.DATEONLY,
      allowNull: false
    },
    fecha_termino: {
      type: DataTypes.DATEONLY
    },
    estado: {
      type: DataTypes.ENUM('Autorizado', 'Revocado'),
      defaultValue: 'Autorizado'
    }
  },
  {
    sequelize,
    tableName: 'empleado_puestos_autorizados',
    timestamps: false,
    underscored: true
  }
);

// ============================================================================
// MODELO: EmpleadoTurnoPermitido (4FN)
// ============================================================================
export class EmpleadoTurnoPermitido extends Model<any, any> {
  public empleado_id!: number;
  public turno_id!: number;
  public fecha_desde!: Date;
  public fecha_hasta?: Date | null;
  public estado!: 'Permitido' | 'Revocado';
}

EmpleadoTurnoPermitido.init(
  {
    empleado_id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      allowNull: false,
      references: { model: Empleado, key: 'id' }
    },
    turno_id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      allowNull: false,
      references: { model: CatalogoTurno, key: 'id' }
    },
    fecha_desde: {
      type: DataTypes.DATEONLY,
      allowNull: false
    },
    fecha_hasta: {
      type: DataTypes.DATEONLY
    },
    estado: {
      type: DataTypes.ENUM('Permitido', 'Revocado'),
      defaultValue: 'Permitido'
    }
  },
  {
    sequelize,
    tableName: 'empleado_turnos_permitidos',
    timestamps: false,
    underscored: true
  }
);

// ============================================================================
// MODELO: NovedadMedicaPermiso
// ============================================================================
export class NovedadMedicaPermiso extends Model<any, any> {
  public id!: number;
  public empleado_id!: number;
  public fecha_inicio!: Date;
  public fecha_fin!: Date;
  public tipo_novedad!: 'Incapacidad' | 'Permiso No Remunerado' | 'Permiso Remunerado' | 'Calamidad';
  public observaciones?: string;
  public documento_soporte?: string;
  public estado!: 'Pendiente' | 'Aprobada' | 'Rechazada';
  public readonly createdAt!: Date;
  public readonly updatedAt!: Date;
}

NovedadMedicaPermiso.init(
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    empleado_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: Empleado,
        key: 'id'
      }
    },
    fecha_inicio: {
      type: DataTypes.DATE,
      allowNull: false
    },
    fecha_fin: {
      type: DataTypes.DATE,
      allowNull: false
    },
    tipo_novedad: {
      type: DataTypes.ENUM('Incapacidad', 'Permiso No Remunerado', 'Permiso Remunerado', 'Calamidad'),
      allowNull: false
    },
    documento_soporte: {
      type: DataTypes.STRING(200)
    },
    observaciones: {
      type: DataTypes.TEXT
    },
    usuario_registro_id: {
      type: DataTypes.INTEGER,
      references: {
        model: UsuarioSistema,
        key: 'id'
      }
    },
    estado: {
      type: DataTypes.ENUM('Pendiente', 'Aprobada', 'Rechazada'),
      defaultValue: 'Pendiente'
    }
  },
  {
    sequelize,
    tableName: 'novedades_medicas_permisos',
    timestamps: true,
    createdAt: 'fecha_creacion',
    updatedAt: 'fecha_actualizacion',
    underscored: true
  }
);

// ============================================================================
// MODELO: HistorialRelevo
// ============================================================================
export class HistorialRelevo extends Model<any, any> {
  public id!: number;
  public cuadrante_original_id!: number;
  public guarda_original_id!: number;
  public guarda_reemplazo_id!: number;
  public puesto_id!: number;
  public fecha_cambio!: Date;
  public motivo?: string;
  public usuario_registro_id?: number;
  public estado!: 'Aprobado' | 'Pendiente' | 'Rechazado';
  public readonly createdAt!: Date;
}

HistorialRelevo.init(
  {
    id: {
      type: DataTypes.BIGINT,
      primaryKey: true,
      autoIncrement: true
    },
    cuadrante_original_id: {
      type: DataTypes.BIGINT,
      allowNull: false,
      references: { model: AsignacionCuadrante, key: 'id' }
    },
    guarda_original_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: { model: Empleado, key: 'id' }
    },
    guarda_reemplazo_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: { model: Empleado, key: 'id' }
    },
    puesto_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: { model: PuestoTrabajo, key: 'id' }
    },
    fecha_cambio: {
      type: DataTypes.DATE,
      allowNull: false
    },
    motivo: { type: DataTypes.STRING(300) },
    usuario_registro_id: {
      type: DataTypes.INTEGER,
      references: { model: UsuarioSistema, key: 'id' }
    },
    estado: {
      type: DataTypes.ENUM('Aprobado', 'Pendiente', 'Rechazado'),
      defaultValue: 'Aprobado'
    }
  },
  {
    sequelize,
    tableName: 'historial_relevos',
    timestamps: true,
    createdAt: 'fecha_creacion',
    updatedAt: false,
    underscored: true
  }
);

// ============================================================================
// MODELO: TotalesNominaMensual
// ============================================================================
export class TotalesNominaMensual extends Model<any, any> {
  public id!: number;
  public empleado_id!: number;
  public anio_mes!: string;
  public readonly createdAt!: Date;
  public readonly updatedAt!: Date;
}

TotalesNominaMensual.init(
  {
    id: {
      type: DataTypes.BIGINT,
      primaryKey: true,
      autoIncrement: true
    },
    empleado_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: Empleado,
        key: 'id'
      }
    },
    anio_mes: {
      type: DataTypes.CHAR(7),
      allowNull: false
    },
    total_horas_diurnas_ordinarias: {
      type: DataTypes.DECIMAL(10, 2),
      defaultValue: 0
    },
    total_horas_nocturnas_ordinarias: {
      type: DataTypes.DECIMAL(10, 2),
      defaultValue: 0
    },
    total_horas_dominicales_diurnas: {
      type: DataTypes.DECIMAL(10, 2),
      defaultValue: 0
    },
    total_horas_dominicales_nocturnas: {
      type: DataTypes.DECIMAL(10, 2),
      defaultValue: 0
    },
    total_horas_extras: {
      type: DataTypes.DECIMAL(10, 2),
      defaultValue: 0
    },
    total_horas_incapacidad: {
      type: DataTypes.DECIMAL(10, 2),
      defaultValue: 0
    },
    total_horas_permiso_no_remunerado: {
      type: DataTypes.DECIMAL(10, 2),
      defaultValue: 0
    },
    dias_libres: {
      type: DataTypes.INTEGER,
      defaultValue: 0
    },
    usuario_genero_id: {
      type: DataTypes.INTEGER,
      references: {
        model: UsuarioSistema,
        key: 'id'
      }
    }
  },
  {
    sequelize,
    tableName: 'totales_nomina_mensual',
    timestamps: true,
    createdAt: 'fecha_generacion',
    updatedAt: false,
    underscored: true
  }
);

// ============================================================================
// RELACIONES
// ============================================================================
Empleado.hasMany(AsignacionCuadrante, { foreignKey: 'empleado_id' });
AsignacionCuadrante.belongsTo(Empleado, { foreignKey: 'empleado_id' });

PuestoTrabajo.hasMany(AsignacionCuadrante, { foreignKey: 'puesto_id' });
AsignacionCuadrante.belongsTo(PuestoTrabajo, { foreignKey: 'puesto_id' });

CatalogoTurno.hasMany(AsignacionCuadrante, { foreignKey: 'turno_id' });
AsignacionCuadrante.belongsTo(CatalogoTurno, { foreignKey: 'turno_id' });

UsuarioSistema.belongsTo(Empleado, { foreignKey: 'empleado_id' });
Empleado.hasOne(UsuarioSistema, { foreignKey: 'empleado_id' });

Empleado.belongsToMany(PuestoTrabajo, {
  through: EmpleadoPuestoAutorizado,
  foreignKey: 'empleado_id',
  otherKey: 'puesto_id',
  as: 'PuestosAutorizados'
});
PuestoTrabajo.belongsToMany(Empleado, {
  through: EmpleadoPuestoAutorizado,
  foreignKey: 'puesto_id',
  otherKey: 'empleado_id'
});
Empleado.belongsToMany(CatalogoTurno, {
  through: EmpleadoTurnoPermitido,
  foreignKey: 'empleado_id',
  otherKey: 'turno_id',
  as: 'TurnosPermitidos'
});
CatalogoTurno.belongsToMany(Empleado, {
  through: EmpleadoTurnoPermitido,
  foreignKey: 'turno_id',
  otherKey: 'empleado_id'
});

HistorialRelevo.belongsTo(AsignacionCuadrante, { foreignKey: 'cuadrante_original_id' });
HistorialRelevo.belongsTo(Empleado, { foreignKey: 'guarda_original_id', as: 'GuardaOriginal' });
HistorialRelevo.belongsTo(Empleado, { foreignKey: 'guarda_reemplazo_id', as: 'GuardaReemplazo' });
HistorialRelevo.belongsTo(PuestoTrabajo, { foreignKey: 'puesto_id' });

NovedadMedicaPermiso.belongsTo(Empleado, { foreignKey: 'empleado_id' });
Empleado.hasMany(NovedadMedicaPermiso, { foreignKey: 'empleado_id' });

TotalesNominaMensual.belongsTo(Empleado, { foreignKey: 'empleado_id' });

export { CalendarioFestivo };

// Exportar todos los modelos
export default {
  Empleado,
  PuestoTrabajo,
  CatalogoTurno,
  UsuarioSistema,
  AsignacionCuadrante,
  EmpleadoPuestoAutorizado,
  EmpleadoTurnoPermitido,
  NovedadMedicaPermiso,
  HistorialRelevo,
  TotalesNominaMensual,
  CalendarioFestivo,
  sequelize
};

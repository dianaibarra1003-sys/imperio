import { DataTypes, Model } from 'sequelize';
import sequelize from '../config/database';

export class CalendarioFestivo extends Model {
  public id!: number;
  public fecha!: Date;
  public nombre_festivo!: string;
  public es_nacional!: boolean;
}

CalendarioFestivo.init(
  {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    fecha: { type: DataTypes.DATEONLY, unique: true, allowNull: false },
    nombre_festivo: { type: DataTypes.STRING(150), allowNull: false },
    es_nacional: { type: DataTypes.BOOLEAN, defaultValue: true },
    pais_codigo: { type: DataTypes.STRING(3), defaultValue: 'COL' }
  },
  { sequelize, tableName: 'calendario_festivos', timestamps: false }
);

export default CalendarioFestivo;

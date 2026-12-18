module.exports = (sequelize, DataTypes) => {
  const BookingPayment = sequelize.define(
    'BookingPayment',
    {
      id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
      booking_id: { type: DataTypes.INTEGER, allowNull: false },
      amount: { type: DataTypes.DECIMAL(12, 2), allowNull: false },
      payment_type: {
        type: DataTypes.ENUM('dp', 'installment', 'full'),
        allowNull: false,
        defaultValue: 'dp',
      },
      proof_url: { type: DataTypes.TEXT('long'), allowNull: false },
      payment_date: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
      verification_status: {
        type: DataTypes.ENUM('pending', 'verified', 'rejected'),
        allowNull: false,
        defaultValue: 'pending',
      },
      verified_by: { type: DataTypes.INTEGER, allowNull: true },
      verified_at: { type: DataTypes.DATE, allowNull: true },
      rejection_reason: { type: DataTypes.TEXT, allowNull: true },
    },
    { tableName: 'booking_payments' }
  );

  BookingPayment.associate = (models) => {
    BookingPayment.belongsTo(models.Booking, { foreignKey: 'booking_id', as: 'booking' });
    BookingPayment.belongsTo(models.User, { foreignKey: 'verified_by', as: 'verifier' });
  };

  return BookingPayment;
};

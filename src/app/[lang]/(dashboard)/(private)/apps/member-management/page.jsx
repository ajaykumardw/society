'use client'

// React Imports
import { useState, useEffect, useCallback } from 'react'

// MUI Imports
import { useSession } from 'next-auth/react'

import Card from '@mui/material/Card'
import CardHeader from '@mui/material/CardHeader'
import Divider from '@mui/material/Divider'
import Table from '@mui/material/Table'
import TableBody from '@mui/material/TableBody'
import TableCell from '@mui/material/TableCell'
import TableContainer from '@mui/material/TableContainer'
import TableHead from '@mui/material/TableHead'
import TableRow from '@mui/material/TableRow'
import TablePagination from '@mui/material/TablePagination'
import Chip from '@mui/material/Chip'
import Button from '@mui/material/Button'
import Typography from '@mui/material/Typography'
import MenuItem from '@mui/material/MenuItem'
import CircularProgress from '@mui/material/CircularProgress'
import Dialog from '@mui/material/Dialog'
import DialogTitle from '@mui/material/DialogTitle'
import DialogContent from '@mui/material/DialogContent'
import DialogActions from '@mui/material/DialogActions'

import { toast } from 'react-toastify'

import CustomTextField from '@core/components/mui/TextField'

const PAYMENT_METHODS = [
  { value: 'cash', label: 'Cash' },
  { value: 'upi', label: 'UPI' },
  { value: 'card', label: 'Card' },
  { value: 'bank_transfer', label: 'Bank Transfer' },
  { value: 'cheque', label: 'Cheque' }
]

const methodLabel = value => PAYMENT_METHODS.find(m => m.value === value)?.label ?? value ?? '-'

const emptyForm = { payment_method: '', amount: '' }

const MemberManagement = () => {

  const URL = process.env.NEXT_PUBLIC_API_URL
  const { data: session } = useSession() || {}
  const token = session?.user?.token

  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(0)
  const [rowsPerPage, setRowsPerPage] = useState(10)

  // payment modal
  const [selected, setSelected] = useState(null)
  const [form, setForm] = useState(emptyForm)
  const [formErrors, setFormErrors] = useState({})
  const [saving, setSaving] = useState(false)

  const loadMembers = useCallback(async () => {
    try {
      setLoading(true)

      const response = await fetch(`${URL}/company/membership/log/data`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        }
      })

      const result = await response.json()

      if (!response.ok) {
        toast.error(result?.message || 'Failed to load members', { autoClose: 1200 })

        return
      }

      setRows(Array.isArray(result?.data) ? result.data : [])
    } catch (error) {
      console.error('Error loading members:', error)
      toast.error('Unexpected error occurred', { autoClose: 1200 })
    } finally {
      setLoading(false)
    }
  }, [URL, token])

  useEffect(() => {
    if (URL && token) loadMembers()
  }, [URL, token, loadMembers])

  const openPayment = row => {
    setSelected(row)
    setForm(emptyForm)
    setFormErrors({})
  }

  const closePayment = () => {
    if (saving) return
    setSelected(null)
  }

  const validate = () => {
    const errs = {}

    if (!form.payment_method) errs.payment_method = 'Payment method is required'

    if (form.amount === '' || Number.isNaN(Number(form.amount)) || Number(form.amount) <= 0) {
      errs.amount = 'Enter a valid amount greater than 0'
    }

    setFormErrors(errs)

    return Object.keys(errs).length === 0
  }

  const submitPayment = async () => {
    if (!selected || !validate()) return

    try {
      setSaving(true)

      const response = await fetch(`${URL}/company/menber/payment/post/data`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          member_log_id: selected._id,
          payment_method: form.payment_method,
          amount: Number(form.amount)
        })
      })

      const result = await response.json()

      if (response.ok) {
        toast.success(result?.message || 'Payment successful', { autoClose: 1000 })
        setSelected(null)
        loadMembers()
      } else {
        toast.error(result?.message || 'Payment failed', { autoClose: 1500 })

        // already paid by someone else: refresh so the row shows Approved
        if (response.status === 409) {
          setSelected(null)
          loadMembers()
        }
      }
    } catch (error) {
      console.error('Payment error:', error)
      toast.error('Unexpected error occurred', { autoClose: 1200 })
    } finally {
      setSaving(false)
    }
  }

  const visibleRows = rows.slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage)

  return (
    <Card>
      <CardHeader title='Member Management' />
      <Divider />

      <TableContainer>
        <Table>
          <TableHead>
            <TableRow>
              <TableCell>#</TableCell>
              <TableCell>Membership ID</TableCell>
              <TableCell>Member</TableCell>
              <TableCell>Tower</TableCell>
              <TableCell>Floor</TableCell>
              <TableCell>Apartment</TableCell>
              <TableCell>Status</TableCell>
              <TableCell>Amount</TableCell>
              <TableCell>Payment Method</TableCell>
              <TableCell align='center'>Action</TableCell>
            </TableRow>
          </TableHead>

          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={10} align='center'>
                  <CircularProgress size={28} />
                </TableCell>
              </TableRow>
            ) : visibleRows.length === 0 ? (
              <TableRow>
                <TableCell colSpan={10} align='center'>
                  <Typography variant='body2'>No members found</Typography>
                </TableCell>
              </TableRow>
            ) : (
              visibleRows.map((row, index) => (
                <TableRow key={row._id} hover>
                  <TableCell>{page * rowsPerPage + index + 1}</TableCell>
                  <TableCell>{row.membership_id}</TableCell>
                  <TableCell>{row.user_name}</TableCell>
                  <TableCell>{row.tower_name}</TableCell>
                  <TableCell>{row.floor_name}</TableCell>
                  <TableCell>{row.apartment_no}</TableCell>
                  <TableCell>
                    <Chip
                      size='small'
                      variant='tonal'
                      label={row.is_paid ? 'Approved' : 'Not approved'}
                      color={row.is_paid ? 'success' : 'error'}
                    />
                  </TableCell>
                  <TableCell>{row.payment ? row.payment.amount : '-'}</TableCell>
                  <TableCell>{row.payment ? methodLabel(row.payment.payment_method) : '-'}</TableCell>
                  <TableCell align='center'>
                    {row.is_paid ? (
                      <Typography variant='body2' color='text.disabled'>
                        Paid
                      </Typography>
                    ) : (
                      <Button size='small' variant='contained' onClick={() => openPayment(row)}>
                        Make Payment
                      </Button>
                    )}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </TableContainer>

      <TablePagination
        component='div'
        count={rows.length}
        page={page}
        onPageChange={(_, newPage) => setPage(newPage)}
        rowsPerPage={rowsPerPage}
        onRowsPerPageChange={e => {
          setRowsPerPage(parseInt(e.target.value, 10))
          setPage(0)
        }}
        rowsPerPageOptions={[10, 25, 50]}
      />

      {/* Make Payment modal */}
      <Dialog open={!!selected} onClose={closePayment} fullWidth maxWidth='xs'>
        <DialogTitle>Make Payment</DialogTitle>

        <DialogContent>
          {selected && (
            <Typography variant='body2' className='mbe-4'>
              {selected.user_name} · {selected.tower_name} / {selected.floor_name} / Apt {selected.apartment_no} ·
              Membership #{selected.membership_id}
            </Typography>
          )}

          <div className='flex flex-col gap-4'>
            <CustomTextField
              select
              fullWidth
              label='Payment Method*'
              value={form.payment_method}
              onChange={e => setForm(prev => ({ ...prev, payment_method: e.target.value }))}
              error={!!formErrors.payment_method}
              helperText={formErrors.payment_method}
            >
              {PAYMENT_METHODS.map(method => (
                <MenuItem key={method.value} value={method.value}>
                  {method.label}
                </MenuItem>
              ))}
            </CustomTextField>

            <CustomTextField
              fullWidth
              type='number'
              label='Amount*'
              placeholder='Enter amount'
              value={form.amount}
              onChange={e => setForm(prev => ({ ...prev, amount: e.target.value }))}
              inputProps={{ min: 1 }}
              error={!!formErrors.amount}
              helperText={formErrors.amount}
            />
          </div>
        </DialogContent>

        <DialogActions>
          <Button variant='contained' onClick={submitPayment} disabled={saving}>
            {saving ? <CircularProgress size={20} sx={{ color: 'white' }} /> : 'Pay'}
          </Button>
          <Button variant='tonal' color='secondary' onClick={closePayment} disabled={saving}>
            Cancel
          </Button>
        </DialogActions>
      </Dialog>
    </Card>
  )
}

export default MemberManagement

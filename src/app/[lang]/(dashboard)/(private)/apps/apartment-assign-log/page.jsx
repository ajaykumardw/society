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
import Typography from '@mui/material/Typography'
import MenuItem from '@mui/material/MenuItem'
import CircularProgress from '@mui/material/CircularProgress'

import { toast } from 'react-toastify'

import CustomTextField from '@core/components/mui/TextField'

const TYPE_OPTIONS = [
  { value: 'all', label: 'All' },
  { value: 'alloted', label: 'Alloted' },
  { value: 'registered', label: 'Registered' },
  { value: 'resold', label: 'Resold' }
]

const TYPE_STYLE = {
  alloted: { label: 'Alloted', color: 'info' },
  registered: { label: 'Registered', color: 'success' },
  resold: { label: 'Resold', color: 'warning' }
}

const formatDate = value => {
  if (!value) return '-'

  const date = new Date(value)

  if (Number.isNaN(date.getTime())) return '-'

  return date.toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })
}

const ApartmentAssignLog = () => {
  const URL = process.env.NEXT_PUBLIC_API_URL
  const { data: session } = useSession() || {}
  const token = session?.user?.token

  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(true)
  const [typeFilter, setTypeFilter] = useState('all')
  const [page, setPage] = useState(0)
  const [rowsPerPage, setRowsPerPage] = useState(10)

  const loadLogs = useCallback(async () => {
    try {
      setLoading(true)

      const response = await fetch(`${URL}/company/apartment/log/data`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        }
      })

      const result = await response.json()

      if (!response.ok) {
        toast.error(result?.message || 'Failed to load apartment log', { autoClose: 1200 })

        return
      }

      setRows(Array.isArray(result?.data) ? result.data : [])
    } catch (error) {
      console.error('Error loading apartment log:', error)
      toast.error('Unexpected error occurred', { autoClose: 1200 })
    } finally {
      setLoading(false)
    }
  }, [URL, token])

  useEffect(() => {
    if (URL && token) loadLogs()
  }, [URL, token, loadLogs])

  const filteredRows = typeFilter === 'all' ? rows : rows.filter(row => row.assign_type === typeFilter)
  const visibleRows = filteredRows.slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage)

  return (
    <Card>
      <CardHeader
        title='Apartment Assign Log'
        action={
          <CustomTextField
            select
            size='small'
            label='Type'
            value={typeFilter}
            onChange={e => {
              setTypeFilter(e.target.value)
              setPage(0)
            }}
            sx={{ minWidth: 160 }}
          >
            {TYPE_OPTIONS.map(option => (
              <MenuItem key={option.value} value={option.value}>
                {option.label}
              </MenuItem>
            ))}
          </CustomTextField>
        }
      />
      <Divider />

      <TableContainer>
        <Table>
          <TableHead>
            <TableRow>
              <TableCell>#</TableCell>
              <TableCell>Member</TableCell>
              <TableCell>Tower</TableCell>
              <TableCell>Floor</TableCell>
              <TableCell>Apartment</TableCell>
              <TableCell>Assign Type</TableCell>
              <TableCell>Date</TableCell>
            </TableRow>
          </TableHead>

          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={7} align='center'>
                  <CircularProgress size={28} />
                </TableCell>
              </TableRow>
            ) : visibleRows.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} align='center'>
                  <Typography variant='body2'>No apartment log found</Typography>
                </TableCell>
              </TableRow>
            ) : (
              visibleRows.map((row, index) => {
                const style = TYPE_STYLE[row.assign_type] ?? { label: row.assign_type ?? '-', color: 'default' }

                return (
                  <TableRow key={row._id} hover>
                    <TableCell>{page * rowsPerPage + index + 1}</TableCell>
                    <TableCell>{row.user_name}</TableCell>
                    <TableCell>{row.tower_name}</TableCell>
                    <TableCell>{row.floor_name}</TableCell>
                    <TableCell>{row.apartment_no}</TableCell>
                    <TableCell>
                      <Chip size='small' variant='tonal' label={style.label} color={style.color} />
                    </TableCell>
                    <TableCell>{formatDate(row.assigned_at)}</TableCell>
                  </TableRow>
                )
              })
            )}
          </TableBody>
        </Table>
      </TableContainer>

      <TablePagination
        component='div'
        count={filteredRows.length}
        page={page}
        onPageChange={(_, newPage) => setPage(newPage)}
        rowsPerPage={rowsPerPage}
        onRowsPerPageChange={e => {
          setRowsPerPage(parseInt(e.target.value, 10))
          setPage(0)
        }}
        rowsPerPageOptions={[10, 25, 50]}
      />
    </Card>
  )
}

export default ApartmentAssignLog
